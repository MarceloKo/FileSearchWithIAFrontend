import React, { useState, useCallback } from 'react'
import { Upload, FileText, X, CheckCircle2, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { cn } from '../lib/utils'
import type { FileMetadata, FileUploadResponse } from '../types'

interface FileUploadProps {
  onUploadSuccess?: (response: FileUploadResponse) => void
  onUploadError?: (error: string) => void
}

interface FileWithMetadata {
  file: File
  metadata: FileMetadata
}

export function FileUpload({ onUploadSuccess, onUploadError }: FileUploadProps) {
  const [files, setFiles] = useState<FileWithMetadata[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [dragActive, setDragActive] = useState(false)

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const droppedFiles = Array.from(e.dataTransfer.files)
      .filter(file => file.name.endsWith('.md') || file.name.endsWith('.txt'))
      .map(file => ({ file, metadata: {} }))

    if (droppedFiles.length > 0) {
      setFiles(prev => [...prev, ...droppedFiles])
    }
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files)
        .filter(file => file.name.endsWith('.md') || file.name.endsWith('.txt'))
        .map(file => ({ file, metadata: {} }))

      if (selectedFiles.length > 0) {
        setFiles(prev => [...prev, ...selectedFiles])
      }
    }
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const updateFileMetadata = (index: number, metadata: FileMetadata) => {
    setFiles(prev => prev.map((item, i) =>
      i === index ? { ...item, metadata } : item
    ))
  }

  const handleUpload = async () => {
    if (files.length === 0) return

    setUploading(true)
    setUploadStatus('idle')
    setErrorMessage('')

    try {
      const formData = new FormData()

      files.forEach(({ file, metadata }) => {
        formData.append('file', file)

        if (metadata.path_file_external) {
          formData.append('path_file_external', metadata.path_file_external)
        }
        if (metadata.idempotency) {
          formData.append('idempotency', metadata.idempotency)
        }

        const otherMetadata = Object.entries(metadata)
          .filter(([key]) => key !== 'path_file_external' && key !== 'idempotency')
          .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {})

        if (Object.keys(otherMetadata).length > 0) {
          formData.append('metadata', JSON.stringify(otherMetadata))
        }
      })

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/files/upload`, {
        method: 'POST',
        body: formData,
      })

      const data: FileUploadResponse = await response.json()

      if (data.success) {
        setUploadStatus('success')
        setFiles([])
        onUploadSuccess?.(data)
      } else {
        setUploadStatus('error')
        setErrorMessage(data.error || 'Falha no upload')
        onUploadError?.(data.error || 'Falha no upload')
      }
    } catch (error) {
      setUploadStatus('error')
      const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido ocorreu'
      setErrorMessage(errorMsg)
      onUploadError?.(errorMsg)
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Upload de Arquivos</CardTitle>
        <CardDescription>
          Faça upload de arquivos .md ou .txt para indexação
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
            dragActive ? "border-blue-500 bg-blue-50" : "border-gray-300",
            files.length > 0 && "border-gray-200 bg-gray-50"
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-sm text-gray-600 mb-2">
            Arraste arquivos aqui ou clique para selecionar
          </p>
          <Input
            type="file"
            accept=".md,.txt"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <Label htmlFor="file-upload">
            <Button variant="outline" asChild>
              <span>Selecionar Arquivos</span>
            </Button>
          </Label>
        </div>

        {files.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Arquivos selecionados:</h3>
            {files.map((item, index) => (
              <div key={index} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <FileText className="h-4 w-4 text-gray-500" />
                    <span className="text-sm">{item.file.name}</span>
                    <span className="text-xs text-gray-500">
                      ({(item.file.size / 1024).toFixed(2)} KB)
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFile(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor={`path-${index}`} className="text-xs">
                      Path do arquivo (opcional)
                    </Label>
                    <Input
                      id={`path-${index}`}
                      type="text"
                      placeholder="/docs/example.md"
                      value={item.metadata.path_file_external || ''}
                      onChange={(e) => updateFileMetadata(index, {
                        ...item.metadata,
                        path_file_external: e.target.value
                      })}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor={`idempotency-${index}`} className="text-xs">
                      ID de Idempotência (opcional)
                    </Label>
                    <Input
                      id={`idempotency-${index}`}
                      type="text"
                      placeholder="unique-id-123"
                      value={item.metadata.idempotency || ''}
                      onChange={(e) => updateFileMetadata(index, {
                        ...item.metadata,
                        idempotency: e.target.value
                      })}
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {uploadStatus === 'success' && (
          <div className="flex items-center space-x-2 text-green-600">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-sm">Upload realizado com sucesso!</span>
          </div>
        )}

        {uploadStatus === 'error' && (
          <div className="flex items-center space-x-2 text-red-600">
            <AlertCircle className="h-5 w-5" />
            <span className="text-sm">{errorMessage}</span>
          </div>
        )}

        <Button
          onClick={handleUpload}
          disabled={files.length === 0 || uploading}
          className="w-full"
        >
          {uploading ? 'Enviando...' : `Enviar ${files.length} arquivo(s)`}
        </Button>
      </CardContent>
    </Card>
  )
}