import { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, GripVertical } from 'lucide-react';
import './ImageUploader.css';

const ImageUploader = ({ images = [], onChange, maxImages = 6 }) => {
    const [dragOver, setDragOver] = useState(false);
    const [dragIndex, setDragIndex] = useState(null);
    const fileInputRef = useRef(null);

    const handleFiles = (files) => {
        const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
        if (validFiles.length === 0) return;

        const remaining = maxImages - images.length;
        const toAdd = validFiles.slice(0, remaining);

        const newImages = toAdd.map(file => ({
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file,
            preview: URL.createObjectURL(file),
            name: file.name,
            size: file.size,
        }));

        onChange([...images, ...newImages]);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = () => {
        setDragOver(false);
    };

    const handleFileSelect = (e) => {
        handleFiles(e.target.files);
        e.target.value = ''; // reset so same file can be re-selected
    };

    const removeImage = (id) => {
        const updated = images.filter(img => img.id !== id);
        onChange(updated);
    };

    const setPrimary = (id) => {
        const target = images.find(img => img.id === id);
        if (!target) return;
        const rest = images.filter(img => img.id !== id);
        onChange([target, ...rest]);
    };

    // Drag-to-reorder
    const handleReorderDragStart = (index) => {
        setDragIndex(index);
    };

    const handleReorderDragOver = (e, index) => {
        e.preventDefault();
        if (dragIndex === null || dragIndex === index) return;
        const reordered = [...images];
        const [moved] = reordered.splice(dragIndex, 1);
        reordered.splice(index, 0, moved);
        onChange(reordered);
        setDragIndex(index);
    };

    const handleReorderDragEnd = () => {
        setDragIndex(null);
    };

    const formatSize = (bytes) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <div className="image-uploader">
            <label className="input-label">Product Images ({images.length}/{maxImages})</label>

            {/* Drop zone */}
            {images.length < maxImages && (
                <div
                    className={`upload-dropzone ${dragOver ? 'drag-over' : ''}`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Upload size={24} />
                    <p className="dropzone-text">
                        <strong>Click to upload</strong> or drag & drop
                    </p>
                    <p className="dropzone-hint">PNG, JPG, WEBP up to 5MB each · Max {maxImages} images</p>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileSelect}
                        style={{ display: 'none' }}
                    />
                </div>
            )}

            {/* Image previews */}
            {images.length > 0 && (
                <div className="upload-previews">
                    {images.map((img, index) => (
                        <div
                            key={img.id}
                            className={`upload-preview-item ${index === 0 ? 'primary' : ''} ${dragIndex === index ? 'dragging' : ''}`}
                            draggable
                            onDragStart={() => handleReorderDragStart(index)}
                            onDragOver={(e) => handleReorderDragOver(e, index)}
                            onDragEnd={handleReorderDragEnd}
                        >
                            <div className="preview-drag-handle" title="Drag to reorder">
                                <GripVertical size={14} />
                            </div>

                            <div className="preview-image">
                                <img src={img.preview} alt={img.name} />
                            </div>

                            <div className="preview-info">
                                <span className="preview-name">{img.name}</span>
                                <span className="preview-size">{formatSize(img.size)}</span>
                                {index === 0 && <span className="preview-primary-badge">PRIMARY</span>}
                            </div>

                            <div className="preview-actions">
                                {index !== 0 && (
                                    <button
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => setPrimary(img.id)}
                                        title="Set as primary image"
                                        type="button"
                                    >
                                        Set Primary
                                    </button>
                                )}
                                <button
                                    className="btn btn-ghost btn-icon"
                                    onClick={() => removeImage(img.id)}
                                    title="Remove image"
                                    type="button"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ImageUploader;
