'use client';

import { useState, useCallback } from 'react';
import { useUIForgeStore } from '@/stores/uiforge-store';

interface ScannedImage {
  name: string;
  dataUrl: string;
  selected: boolean;
}

export function SmartImport() {
  const toggleImportDialog = useUIForgeStore(s => s.toggleImportDialog);
  const addItems = useUIForgeStore(s => s.addItems);

  const [scanning, setScanning] = useState(false);
  const [scannedImages, setScannedImages] = useState<ScannedImage[]>([]);
  const [phase, setPhase] = useState<'drop' | 'select'>('drop');

  const imageExtensions = ['.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif', '.bmp', '.ico'];

  const isImageFile = (name: string) => {
    const lower = name.toLowerCase();
    return imageExtensions.some(ext => lower.endsWith(ext));
  };

  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const nameFromFile = (filename: string): string => {
    return filename
      .replace(/\.[^.]+$/, '') // remove extension
      .replace(/[_-]/g, ' ')  // convert separators to spaces
      .replace(/([a-z])([A-Z])/g, '$1 $2') // camelCase to spaces
      .replace(/\s+/g, ' ')
      .trim();
  };

  const scanFiles = useCallback(async (items: DataTransferItemList | FileList) => {
    setScanning(true);
    const images: ScannedImage[] = [];

    const processFile = async (file: File) => {
      if (isImageFile(file.name)) {
        try {
          const dataUrl = await fileToDataUrl(file);
          images.push({
            name: nameFromFile(file.name),
            dataUrl,
            selected: true,
          });
        } catch { /* skip unreadable files */ }
      }
    };

    const processEntry = async (entry: FileSystemEntry) => {
      if (entry.isFile) {
        const file = await new Promise<File>((resolve, reject) => {
          (entry as FileSystemFileEntry).file(resolve, reject);
        });
        await processFile(file);
      } else if (entry.isDirectory) {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        const entries = await new Promise<FileSystemEntry[]>((resolve, reject) => {
          reader.readEntries(resolve, reject);
        });
        for (const e of entries) {
          await processEntry(e);
        }
      }
    };

    // Handle DataTransferItemList (drag & drop with folder support)
    if ('length' in items && items.length > 0 && 'webkitGetAsEntry' in (items[0] as DataTransferItem)) {
      const dtItems = items as DataTransferItemList;
      for (let i = 0; i < dtItems.length; i++) {
        const entry = (dtItems[i] as DataTransferItem).webkitGetAsEntry?.();
        if (entry) {
          await processEntry(entry);
        }
      }
    } else {
      // Handle FileList (file input)
      const fileList = items as FileList;
      for (let i = 0; i < fileList.length; i++) {
        await processFile(fileList[i]);
      }
    }

    setScannedImages(images);
    setScanning(false);
    if (images.length > 0) {
      setPhase('select');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    scanFiles(e.dataTransfer.items);
  }, [scanFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      scanFiles(e.target.files);
    }
  }, [scanFiles]);

  const toggleImage = (index: number) => {
    setScannedImages(prev => prev.map((img, i) =>
      i === index ? { ...img, selected: !img.selected } : img
    ));
  };

  const selectAll = () => setScannedImages(prev => prev.map(img => ({ ...img, selected: true })));
  const clearAll = () => setScannedImages(prev => prev.map(img => ({ ...img, selected: false })));

  const handleImport = () => {
    const selected = scannedImages.filter(img => img.selected);
    addItems(selected.map(img => ({
      name: img.name,
      imageUrl: img.dataUrl,
      description: '',
    })));
    toggleImportDialog(false);
  };

  const selectedCount = scannedImages.filter(img => img.selected).length;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 3000,
      }}
      onClick={() => toggleImportDialog(false)}
    >
      <div
        style={{
          width: 560,
          maxHeight: '80vh',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          boxShadow: '0 16px 64px rgba(0,0,0,0.5)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
          {phase === 'drop' ? 'Import Items' : `Found ${scannedImages.length} images`}
        </h2>

        {phase === 'drop' ? (
          <>
            {/* Drop zone */}
            <div
              onDrop={handleDrop}
              onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
              style={{
                border: '2px dashed var(--border)',
                borderRadius: 12,
                padding: 48,
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'border-color 0.15s',
              }}
              onDragEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
              onDragLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
            >
              {scanning ? (
                <div style={{ color: 'var(--accent)', fontSize: 14 }}>Scanning for images...</div>
              ) : (
                <>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                    Drop files or folders here
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    Supports images, folders, and asset packs. We'll find the images automatically.
                  </div>
                </>
              )}
            </div>

            {/* File input fallback */}
            <div style={{ textAlign: 'center' }}>
              <label
                style={{
                  padding: '8px 16px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--text-secondary)',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Or browse files
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileInput}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </>
        ) : (
          <>
            {/* Selection controls */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                onClick={selectAll}
                style={{ padding: '4px 10px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer' }}
              >
                Select All
              </button>
              <button
                onClick={clearAll}
                style={{ padding: '4px 10px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer' }}
              >
                Clear
              </button>
              <div style={{ flex: 1 }} />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{selectedCount} selected</span>
            </div>

            {/* Image grid */}
            <div style={{ flex: 1, overflowY: 'auto', maxHeight: 400 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {scannedImages.map((img, i) => (
                  <div
                    key={i}
                    onClick={() => toggleImage(i)}
                    style={{
                      padding: 8,
                      background: img.selected ? 'rgba(124, 91, 245, 0.15)' : 'var(--bg-surface)',
                      border: img.selected ? '2px solid var(--accent)' : '2px solid var(--border)',
                      borderRadius: 8,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      transition: 'all 0.1s',
                    }}
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.name}
                      style={{ width: 64, height: 64, objectFit: 'contain', borderRadius: 4 }}
                    />
                    <input
                      value={img.name}
                      onChange={e => {
                        e.stopPropagation();
                        setScannedImages(prev => prev.map((im, idx) =>
                          idx === i ? { ...im, name: e.target.value } : im
                        ));
                      }}
                      onClick={e => e.stopPropagation()}
                      style={{
                        width: '100%',
                        padding: '2px 4px',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--text-secondary)',
                        fontSize: 10,
                        textAlign: 'center',
                        outline: 'none',
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Import button */}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => { setPhase('drop'); setScannedImages([]); }}
                style={{ padding: '8px 16px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
              >
                Back
              </button>
              <button
                onClick={handleImport}
                disabled={selectedCount === 0}
                style={{
                  padding: '8px 20px',
                  background: selectedCount > 0 ? 'var(--accent)' : 'var(--bg-surface)',
                  border: 'none',
                  borderRadius: 8,
                  color: selectedCount > 0 ? 'white' : 'var(--text-muted)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: selectedCount > 0 ? 'pointer' : 'default',
                }}
              >
                Import {selectedCount} Item{selectedCount !== 1 ? 's' : ''}
              </button>
            </div>
          </>
        )}

        {/* Close */}
        <button
          onClick={() => toggleImportDialog(false)}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            fontSize: 20,
            lineHeight: 1,
          }}
        >
          x
        </button>
      </div>
    </div>
  );
}
