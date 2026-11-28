import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PhoneOtpService } from './phone-otp.service';
import { TokenService } from './token.service';
import { AccessTokenStrategy } from './strategies/access-token.strategy';

@Module({
  imports: [PassportModule, JwtModule.register({}), UsersModule, NotificationsModule],
  controllers: [AuthController],
  providers: [AuthService, TokenService, PhoneOtpService, AccessTokenStrategy],
  exports: [AuthService, TokenService, PassportModule, JwtModule],
})
export class AuthModule {}
