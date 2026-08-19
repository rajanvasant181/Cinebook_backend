import { ArrayNotEmpty, IsArray, IsNotEmpty, IsString } from 'class-validator';

export class HoldSeatsDto {
  @IsString()
  @IsNotEmpty()
  showtimeId!: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  seatIds!: string[]; // Array of ShowtimeSeat IDs
}
