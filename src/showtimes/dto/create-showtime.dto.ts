import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateShowtimeDto {
  @IsString()
  @IsNotEmpty()
  movieId!: string;

  @IsString()
  @IsNotEmpty()
  screenId!: string;

  @IsString()
  @IsNotEmpty()
  startTime!: string; // ISO date string e.g. "2026-08-20T14:30:00Z"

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
