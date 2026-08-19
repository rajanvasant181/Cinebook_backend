import { IsArray, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { AgeRating, MovieStatus } from '@prisma/client';

export class UpdateMovieDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  synopsis?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  durationMins?: number;

  @IsEnum(AgeRating)
  @IsOptional()
  ageRating?: AgeRating;

  @IsString()
  @IsOptional()
  language?: string;

  @IsString()
  @IsOptional()
  releaseDate?: string;

  @IsString()
  @IsOptional()
  posterUrl?: string;

  @IsString()
  @IsOptional()
  backdropUrl?: string;

  @IsString()
  @IsOptional()
  trailerUrl?: string;

  @IsArray()
  @IsOptional()
  genres?: string[];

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
