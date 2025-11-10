import { Body, Controller, Post } from '@nestjs/common';
import { FakeMessageService } from './fake-message.service.js';
import { SimulateFileMessageDto } from './dto/simulate-file-message.dto.js';

@Controller('simulate-message')
export class SimulateMessageController {
  constructor(private readonly fakeMessageService: FakeMessageService) {}

  @Post('text')
  async simulateText(@Body() body: { from: string; text: string }) {
    return await this.fakeMessageService.simulateTextMessage(body.from, body.text);
  }

  @Post('audio')
  async simulateAudio(@Body() body: { from: string; audioUrl: string }) {
    return await this.fakeMessageService.simulateAudioMessage(body.from, body.audioUrl);
  }

  @Post('image')
  async simulateImage(@Body() body: { from: string; imageUrl: string }) {
    return await this.fakeMessageService.simulateImageMessage(body.from, body.imageUrl);
  }

  @Post('file')
  async simulateFile(@Body() body: SimulateFileMessageDto) {
    return await this.fakeMessageService.simulateFileMessage(body.from, body.fileBase64, body.mimetype, body.filename, body.caption);
  }
}
