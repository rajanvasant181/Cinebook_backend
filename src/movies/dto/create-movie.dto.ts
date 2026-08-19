import { IsArray, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { AgeRating, MovieStatus } from '@prisma/client';

export class CreateMovieDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  synopsis!: string;

  @IsNumber()
  @Min(1)
  durationMins!: number;

  @IsEnum(AgeRating)
  @IsOptional()
  ageRating?: AgeRating;

  @IsString()
  @IsOptional()
  language?: string;

  @IsString()
  @IsNotEmpty()
  releaseDate!: string; // ISO date string e.g. "2026-08-20"

  @IsString()
  @IsNotEmpty()
  posterUrl!: string;

  @IsString()
  @IsOptional()
  backdropUrl?: string;

  @IsString()
  @IsOptional()
  trailerUrl?: string;

  @IsArray()
  genres!: string[]; // e.g. ["Action", "Sci-Fi"]

  @IsArray()
  @IsOptional()
  cast?: { name: string; role: string; image?: string }[];

  @IsString()
  @IsOptional()
  director?: string;

  @IsEnum(MovieStatus)
  @IsOptional()
  status?: MovieStatus;

  @IsNumber()
  @IsOptional()
  rating?: number;
}
