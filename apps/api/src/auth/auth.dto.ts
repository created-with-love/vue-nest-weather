import { IsEmail, IsIn, IsString, Length, MaxLength } from 'class-validator';

export class CredentialsDto {
  @IsEmail({}, { message: 'Enter a valid email' })
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(8, 72, { message: 'Password must be 8–72 characters long' })
  password!: string;
}

export class SettingsDto {
  @IsIn(['metric', 'imperial'])
  units!: 'metric' | 'imperial';
}
