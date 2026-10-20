export interface MunicipalityRegion {
  id: string;
  municipalityId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    serviceRequests: number;
  };
}

export interface CreateMunicipalityRegionData {
  name: string;
}

export interface UpdateMunicipalityRegionData {
  name?: string;
  isActive?: boolean;
}

export interface ListMunicipalityRegionsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export interface MunicipalityRegionsResponse {
  regions: MunicipalityRegion[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}