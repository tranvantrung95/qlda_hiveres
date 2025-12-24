import React, { useRef, useState } from 'react';
import { Upload, X, File, Image, FileText, Archive, Loader2 } from 'lucide-react';
import { uploadsAPI } from '../../services/api';

interface FileUploadProps {
  taskId?: string;
  projectId?: string;
  onUpload?: (files: any[]) => void;
  multiple?: boolean;
  maxSize?: number; // MB
  accept?: string;
  className?: string;
}

interface UploadedFile {
  id: string;
  name: string;
  url: string;
  type: string;
  size: string;
}

export function FileUpload({
  taskId,
  projectId,
  onUpload,
  multiple = true,
  maxSize = 50,
  accept,
  className = '',
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState('');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      await uploadFiles(files);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadFiles(files);
    }
    // Reset input
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const uploadFiles = async (files: FileList) => {
    setError('');
    setUploading(true);

    try {
      // Validate file sizes
      for (const file of Array.from(files)) {
        if (file.size > maxSize * 1024 * 1024) {
          setError(`File "${file.name}" vượt quá ${maxSize}MB`);
          setUploading(false);
          return;
        }
      }

      let result: any[];
      
      if (files.length === 1) {
        const uploaded = await uploadsAPI.upload(files[0], taskId, projectId);
        result = [uploaded];
      } else {
        result = await uploadsAPI.uploadMultiple(files, taskId, projectId);
      }

      setUploadedFiles(prev => [...prev, ...result]);
      onUpload?.(result);
    } catch (err: any) {
      setError(err.message || 'Lỗi upload file');
    } finally {
      setUploading(false);
    }
  };

  const removeFile = async (fileId: string) => {
    try {
      await uploadsAPI.delete(fileId);
      setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    } catch (err) {
      console.error('Error removing file:', err);
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <Image className="w-5 h-5 text-blue-400" />;
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-400" />;
      case 'document':
        return <FileText className="w-5 h-5 text-blue-400" />;
      case 'archive':
        return <Archive className="w-5 h-5 text-yellow-400" />;
      default:
        return <File className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className={className}>
      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`
          relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer
          transition-colors
          ${isDragging 
            ? 'border-primary-500 bg-primary-500/10' 
            : 'border-dark-500 hover:border-primary-500/50 hover:bg-dark-700/50'
          }
          ${uploading ? 'pointer-events-none opacity-60' : ''}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          onChange={handleFileSelect}
          className="hidden"
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
            <p className="text-sm text-gray-400">Đang upload...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-dark-600 flex items-center justify-center">
              <Upload className="w-6 h-6 text-gray-400" />
            </div>
            <div>
              <p className="text-sm text-white font-medium">
                Kéo thả file vào đây hoặc <span className="text-primary-400">chọn file</span>
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Hỗ trợ: Hình ảnh, PDF, Word, Excel, ZIP (tối đa {maxSize}MB)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mt-2 p-2 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Uploaded Files List */}
      {uploadedFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium text-gray-400">Files đã upload:</p>
          {uploadedFiles.map(file => (
            <div
              key={file.id}
              className="flex items-center justify-between p-3 bg-dark-700 rounded-lg"
            >
              <div className="flex items-center gap-3">
                {getFileIcon(file.type)}
                <div>
                  <p className="text-sm text-white truncate max-w-[200px]">{file.name}</p>
                  <p className="text-xs text-gray-500">{file.size}</p>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(file.id);
                }}
                className="p-1 hover:bg-dark-600 rounded text-gray-400 hover:text-red-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}




