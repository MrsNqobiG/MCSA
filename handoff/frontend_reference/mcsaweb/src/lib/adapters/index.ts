import type {
  BrotherhoodData,
  GrowthData,
  HelpData,
  HomeData,
  MessagesData,
  ProfileData,
  Result,
  StaffData
} from '$contracts/app';

export interface MCSAAdapter {
  getHome(): Promise<Result<HomeData>>;
  saveCheckIn(mood: HomeData['checkIn']['mood']): Promise<Result<HomeData['checkIn']>>;
  getBrotherhood(): Promise<Result<BrotherhoodData>>;
  getGrowth(): Promise<Result<GrowthData>>;
  getMessages(): Promise<Result<MessagesData>>;
  getProfile(): Promise<Result<ProfileData>>;
  getHelp(): Promise<Result<HelpData>>;
  getStaff(): Promise<Result<StaffData>>;
}

export { mockAdapter } from './mock';
