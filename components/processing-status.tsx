'use client';

import { CheckCircle, AlertCircle, Clock, XCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProcessingFile {
  file: File;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

interface ProcessingStatusProps {
  files: ProcessingFile[];
  totalFiles: number;
  completedFiles: number;
}

export function ProcessingStatus({ files, totalFiles, completedFiles }: ProcessingStatusProps) {
  const progressPercentage = totalFiles > 0 ? Math.round((completedFiles / totalFiles) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Overall Progress */}
      <div className="bg-card border border-border rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-foreground">Processing Images</h3>
          <span className="text-sm text-muted-foreground">
            {completedFiles} / {totalFiles} completed
          </span>
        </div>
        
        {/* Progress Bar */}
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        
        <p className="text-xs text-muted-foreground mt-2">
          {progressPercentage}% complete • OCR extraction in progress
        </p>
      </div>

      {/* Individual File Status */}
      <div className="bg-card border border-border rounded-lg divide-y divide-border max-h-[300px] overflow-y-auto">
        {files.map((item, index) => (
          <div
            key={`${item.file.name}-${index}`}
            className="flex items-center gap-3 p-3"
          >
            {/* Status Icon */}
            <div className="flex-shrink-0">
              {item.status === 'pending' && (
                <Clock className="w-5 h-5 text-muted-foreground" />
              )}
              {item.status === 'processing' && (
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              )}
              {item.status === 'completed' && (
                <CheckCircle className="w-5 h-5 text-success" />
              )}
              {item.status === 'error' && (
                <XCircle className="w-5 h-5 text-destructive" />
              )}
            </div>

            {/* File Info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {item.file.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {item.status === 'pending' && 'Waiting...'}
                {item.status === 'processing' && 'Extracting text...'}
                {item.status === 'completed' && 'Extraction complete'}
                {item.status === 'error' && (item.error || 'Processing failed')}
              </p>
            </div>

            {/* Progress for processing items */}
            {item.status === 'processing' && (
              <div className="w-16">
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-200"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// Stats Cards Component
interface ExtractionStatsProps {
  total: number;
  extracted: number;
  partial: number;
  failed: number;
  verified: number;
  needsReview: number;
}

export function ExtractionStats({ 
  total, 
  extracted, 
  partial, 
  failed, 
  verified,
  needsReview 
}: ExtractionStatsProps) {
  const stats = [
    { label: 'Total', value: total, color: 'bg-primary/10 text-primary' },
    { label: 'Extracted', value: extracted, color: 'bg-success/10 text-success' },
    { label: 'Partial', value: partial, color: 'bg-warning/10 text-warning' },
    { label: 'Failed', value: failed, color: 'bg-destructive/10 text-destructive' },
    { label: 'Verified', value: verified, color: 'bg-success/10 text-success' },
    { label: 'Needs Review', value: needsReview, color: 'bg-warning/10 text-warning' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
      {stats.map(stat => (
        <div
          key={stat.label}
          className={cn(
            'rounded-lg p-3 text-center',
            stat.color
          )}
        >
          <p className="text-2xl font-bold">{stat.value}</p>
          <p className="text-xs font-medium opacity-80">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
