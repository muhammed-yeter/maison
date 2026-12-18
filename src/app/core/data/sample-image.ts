import { environment } from '../../../environments/environment';

export const sampleImage = (file: string): string => {
  const base = environment.sample_images_url.trim();
  return base ? `${base.replace(/\/+$/, '')}/${file}` : `images/${file}`;
};
