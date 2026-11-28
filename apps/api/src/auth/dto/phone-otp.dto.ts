import { IsString, Length, Matches } from 'class-validator';

const INDIAN_MOBILE = /^[6-9]\d{9}$/;

export class RequestPhoneOtpDto {
  @Matches(INDIAN_MOBILE, { message: 'phone must be a valid 10-digit Indian mobile number' })
  phone!: string;
}

export class VerifyPhoneOtpDto extends RequestPhoneOtpDto {
  @IsString()
  @Length(6, 6)
  code!: string;
}
