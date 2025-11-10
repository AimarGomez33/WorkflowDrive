import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SimulateFileMessageDto {
  @IsString()
  @IsNotEmpty()
  from!: string;

  @IsString()
  @IsNotEmpty()
  fileBase64!: string;

  @IsString()
  @IsNotEmpty()
  mimetype!: string;

  @IsString()
  @IsNotEmpty()
  filename!: string;

  @IsString()
  @IsOptional()
  caption?: string;
}
