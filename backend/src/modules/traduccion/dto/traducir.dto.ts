import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class TraducirDto {
  @ApiProperty({ maxLength: 4000, example: 'Creemos que cada vida puede renacer.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  texto: string;
}

export class TraduccionDto {
  @ApiProperty({ nullable: true, example: 'We believe every life can be reborn.' })
  texto: string | null;
}
