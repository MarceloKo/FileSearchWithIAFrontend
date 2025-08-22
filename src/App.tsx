import { useState } from 'react'
import { FileUpload } from './components/FileUpload'
import { ChatInterface } from './components/ChatInterface'
import type { FileUploadResponse } from './types'
import { CheckCircle2 } from 'lucide-react'

function App() {
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([])
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)

  const handleUploadSuccess = (response: FileUploadResponse) => {
    if (response.data) {
      const newFiles = response.data.map(file => file.filename)
      setUploadedFiles(prev => [...prev, ...newFiles])
      setShowSuccessMessage(true)
      setTimeout(() => setShowSuccessMessage(false), 5000)
    }
  }

  const handleUploadError = (error: string) => {
    console.error('Upload error:', error)
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Sistema de Busca com IA
          </h1>
          <p className="text-gray-600">
            Faça upload de documentos e converse com a IA sobre o conteúdo
          </p>
        </div>

        {showSuccessMessage && (
          <div className="mb-6 mx-auto max-w-2xl">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <p className="text-sm text-green-800">
                Arquivos enviados e indexados com sucesso! Você já pode fazer perguntas sobre eles.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
          <div className="space-y-6">
            <FileUpload 
              onUploadSuccess={handleUploadSuccess}
              onUploadError={handleUploadError}
            />
            
            {uploadedFiles.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="text-sm font-medium mb-3">Arquivos Indexados:</h3>
                <div className="space-y-1">
                  {uploadedFiles.map((filename, index) => (
                    <div key={index} className="text-sm text-gray-600 flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3 text-green-500" />
                      {filename}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <ChatInterface />
          </div>
        </div>
      </div>
    </main>
  )
}

export default App