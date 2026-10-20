export interface CreateManagerData {
  name: string;
  email: string;
  password: string;
  phone?: string;
  cpf: string;
  birthDate?: string;
  municipalityId: string;
}

export interface Municipality {
  id: string;
  name: string;
  state: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  updatedAt: string;
  _count?: {
    users: number;
    requests: number;
  };
}
