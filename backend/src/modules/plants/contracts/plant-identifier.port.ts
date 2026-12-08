import type { UploadedImageFile } from '../../../infrastructure/storage/image-upload.validator';

export const PLANT_IDENTIFIER_PORT = Symbol('PLANT_IDENTIFIER_PORT');

export type PlantOrgan = 'auto' | 'leaf' | 'flower' | 'fruit' | 'bark';

export interface IdentifyPlantRequest {
  image: UploadedImageFile;
  organ?: PlantOrgan;
  lang?: string;
}

export interface PlantIdentificationCandidate {
  popularName: string | null;
  commonNames: string[];
  scientificName: string | null;
  scientificNameWithAuthor: string | null;
  family: string | null;
  genus: string | null;
  score: number | null;
}

export interface PlantIdentificationResult {
  provider: 'plantnet';
  identified: boolean;
  popularName: string | null;
  commonNames: string[];
  scientificName: string | null;
  scientificNameWithAuthor: string | null;
  family: string | null;
  genus: string | null;
  score: number | null;
  careGuidance: string | null;
  alternatives: PlantIdentificationCandidate[];
}

export interface PlantIdentifierPort {
  identify(request: IdentifyPlantRequest): Promise<PlantIdentificationResult>;
}
