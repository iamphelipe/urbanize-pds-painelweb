export interface ServiceCategory {
  id: string;
  municipalityId: string;
  departmentId: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentCategoryInput {
  id?: string;
  name: string;
  description?: string | null;
}

export interface DepartmentCounts {
  users: number;
  serviceRequests: number;
  serviceCategories?: number;
}

export interface Department {
  id: string;
  municipalityId: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  serviceCategories?: ServiceCategory[];
  _count?: DepartmentCounts;
}

export interface CreateDepartmentData {
  name: string;
  description?: string;
  categories?: DepartmentCategoryInput[];
}

export interface UpdateDepartmentData {
  name?: string;
  description?: string | null;
  isActive?: boolean;
  categories?: DepartmentCategoryInput[];
}

export interface ListDepartmentsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export interface DepartmentsResponse {
  departments: Department[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
