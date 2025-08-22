export interface FileMetadata {
  path_file_external?: string
  idempotency?: string
  [key: string]: string | undefined
}

export interface FileData {
  filename: string
  path_file_external?: string
  status: string
}

export interface FileUploadResponse {
  success: boolean
  data?: FileData[]
  error?: string
}

export interface ChatResponse {
  success: boolean
  answer?: string
  sources?: Array<{
    filename: string
    fileUrl: string
    relevance: number
    excerpt: string
  }>
  error?: string
}