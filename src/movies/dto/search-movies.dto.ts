import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from "class-validator";
import { Genre } from "../entities/movie.entity";

export class SearchMoviesDto {
  @ApiPropertyOptional({
    enum: Genre,
    example: Genre.SCIFI,
    description: "Filtra por género",
  })
  @IsOptional()
  @IsEnum(Genre)
  genre?: Genre;

  @ApiPropertyOptional({
    example: 2010,
    minimum: 1888,
    maximum: 2030,
    description: "Filtra por año exacto",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1888)
  @Max(2030)
  year?: number;

  @ApiPropertyOptional({
    example: 8.5,
    minimum: 0,
    maximum: 10,
    description: "Filtra películas con rating mayor o igual a este valor",
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(10)
  minRating?: number;
}
