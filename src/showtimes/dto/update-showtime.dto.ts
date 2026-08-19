import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateShowtimeDto {
  @IsString()
  @IsOptional()
  startTime?: string;

  @IsString()
  @IsOptional()
  endTime?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  regularPrice?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  premiumPrice?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  vipPrice?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  reclinerPrice?: number;
}
