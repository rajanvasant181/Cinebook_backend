import { ArrayNotEmpty, IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class BookingAddonItemDto {
  @IsString()
  @IsNotEmpty()
  addonId!: string;

  @IsNumber()
  @Min(1)
  quantity!: number;
}

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  showtimeId!: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  seatIds!: string[]; // ShowtimeSeat IDs

  @IsArray()
  @IsOptional()
  addons?: BookingAddonItemDto[];
}
