import { api } from "../../../lib/api"

export interface PropertyType {
  id: string
  name: string
  category: {
    id: string
    name: string
  }
}

export async function getPropertyTypes(): Promise<PropertyType[]> {
  const response = await api.get('/properties/types')

  return response.data.data
}