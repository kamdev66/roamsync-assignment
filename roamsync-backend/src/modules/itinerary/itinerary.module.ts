import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ItineraryController } from './itinerary.controller';
import { ItineraryService } from './itinerary.service';
import { TravelPackage, TravelPackageSchema } from '../booking/schemas/travel-package.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TravelPackage.name, schema: TravelPackageSchema },
    ]),
  ],
  controllers: [ItineraryController],
  providers: [ItineraryService],
  exports: [ItineraryService],
})
export class ItineraryModule {}
