import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { Env } from '../common/config/env.validation';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

const OTP_TTL_MS = 5 * 60_000;
const RESEND_COOLDOWN_MS = 30_000;
const MAX_ATTEMPTS = 5;

/**
 * Issues and validates single-use phone codes. Delivery is intentionally
 * split out: local development logs the code, while production hands it to
 * the notification queue so a real SMS adapter can be dropped in later.
 */
@Injectable()
export class PhoneOtpService {
  private readonly logger = new Logger(PhoneOtpService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    private readonly notifications: NotificationsService,
  ) {}

  async request(phone: string): Promise<{ accepted: true; devCode?: string }> {
    const now = new Date();
    const recent = await this.prisma.phoneOtpChallenge.findFirst({
      where: { phone, createdAt: { gte: new Date(now.getTime() - RESEND_COOLDOWN_MS) } },
      orderBy: { createdAt: 'desc' },
    });
    if (recent) return { accepted: true };

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    // A freshly issued code invalidates any earlier one for this number.
    await this.prisma.phoneOtpChallenge.updateMany({
      where: { phone, consumedAt: null },
      data: { consumedAt: now },
    });
    await this.prisma.phoneOtpChallenge.create({
      data: {
        phone,
        codeHash: this.hash(phone, code),
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
      },
    });

    // Keep the table bounded without touching live challenges.
    await this.prisma.phoneOtpChallenge.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - 24 * 60 * 60_000) } },
    });

    await this.deliver(phone, code);

    // Dev-only convenience for local testing. Production never receives the
    // code in the API response, even if NODE_ENV is misconfigured on the client.
    const devCode =
      this.config.get('NODE_ENV', { infer: true }) === 'production' ? undefined : code;
    return { accepted: true, ...(devCode ? { devCode } : {}) };
  }

  /** Throws when the code is wrong, expired or already used. */
  async verify(phone: string, code: string): Promise<void> {
    const challenge = await this.prisma.phoneOtpChallenge.findFirst({
      where: { phone },
      orderBy: { createdAt: 'desc' },
    });
    if (!challenge || challenge.expiresAt < new Date()) {
      throw new UnauthorizedException('That code has expired — request a new one');
    }
    if (challenge.consumedAt) {
      throw new UnauthorizedException('That code was already used — request a new one');
    }
    if (challenge.attempts >= MAX_ATTEMPTS) {
      throw new UnauthorizedException('Too many attempts — request a new code');
    }

    if (!this.matches(challenge.codeHash, this.hash(phone, code))) {
      await this.prisma.phoneOtpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('Incorrect verification code');
    }

    await this.prisma.phoneOtpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });
  }

  private hash(phone: string, code: string): string {
    const secret = this.config.get('JWT_ACCESS_SECRET', { infer: true });
    return createHash('sha256').update(`${secret}:otp:${phone}:${code}`).digest('hex');
  }

  private matches(expected: string, actual: string): boolean {
    const a = Buffer.from(expected);
    const b = Buffer.from(actual);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  private async deliver(phone: string, code: string): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) !== 'production') {
      // Local/dev only. Never log a code in production.
      this.logger.warn(`[DEV ONLY] Phone verification code for ${phone}: ${code}`);
      return;
    }

    try {
      await this.notifications.notify('PHONE_OTP', {
        phone,
        data: {
          channels: ['SMS'],
          subject: 'Your Artsheaven code',
          body: `Your Artsheaven verification code is ${code}. It expires in 5 minutes.`,
        },
      });
    } catch (error) {
      // The code remains valid; delivery can be retried by requesting a new one.
      this.logger.error(`Could not deliver phone code: ${(error as Error).message}`);
    }
  }
}
