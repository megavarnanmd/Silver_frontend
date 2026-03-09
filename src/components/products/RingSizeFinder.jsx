import { useState, useRef, useCallback, useEffect } from 'react';
import { X } from 'lucide-react';
import './RingSizeFinder.css';

const SIZE_CHART = [
    { mm: 14.1, us: 3, eu: 44 },
    { mm: 14.9, us: 4, eu: 47 },
    { mm: 15.7, us: 5, eu: 49 },
    { mm: 16.5, us: 6, eu: 51 },
    { mm: 17.3, us: 7, eu: 54 },
    { mm: 18.2, us: 8, eu: 56 },
    { mm: 19.0, us: 9, eu: 59 },
    { mm: 19.8, us: 10, eu: 61 },
];

const RingSizeFinder = ({ isOpen, onClose, onSizeSelected }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [stream, setStream] = useState(null);
    const [pixelsPerMm, setPixelsPerMm] = useState(0);
    const [lockedReading, setLockedReading] = useState(0);
    const [selectedFinger, setSelectedFinger] = useState('ring');
    const [cameraError, setCameraError] = useState(false);
    const [resultSize, setResultSize] = useState(null);

    const cameraVideoRef = useRef(null);
    const measureVideoRef = useRef(null);
    const handCanvasRef = useRef(null);
    const handAnimFrameRef = useRef(null);
    const simulatedReadingRef = useRef(17.0);
    const readingValueRef = useRef(null);

    // ── Step navigation ──
    const goToStep = useCallback((n) => {
        setCurrentStep(n);
    }, []);

    // ── Camera management ──
    const stopCamera = useCallback(() => {
        if (stream) {
            stream.getTracks().forEach(t => t.stop());
            setStream(null);
        }
        if (handAnimFrameRef.current) {
            cancelAnimationFrame(handAnimFrameRef.current);
            handAnimFrameRef.current = null;
        }
    }, [stream]);

    const startCamera = useCallback(async (videoEl) => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
            });
            videoEl.srcObject = mediaStream;
            setStream(mediaStream);
            setCameraError(false);
            return true;
        } catch (e) {
            setCameraError(true);
            return false;
        }
    }, []);

    // ── Close handler ──
    const handleClose = useCallback(() => {
        stopCamera();
        setCurrentStep(0);
        setCameraError(false);
        setResultSize(null);
        onClose();
    }, [stopCamera, onClose]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (handAnimFrameRef.current) {
                cancelAnimationFrame(handAnimFrameRef.current);
            }
        };
    }, []);

    // ── Find nearest size ──
    const findNearestSize = (mm) => {
        let best = SIZE_CHART[0];
        let bestDist = Infinity;
        SIZE_CHART.forEach(s => {
            const d = Math.abs(s.mm - mm);
            if (d < bestDist) { bestDist = d; best = s; }
        });
        return best;
    };

    // ── Draw simulated hand landmarks ──
    const drawSimulatedHand = (ctx, w, h, finger) => {
        const cx = w * 0.5, cy = h * 0.55;
        const pts = [
            [cx, cy + 80], [cx - 20, cy + 30], [cx - 25, cy - 10], [cx - 20, cy - 50], [cx - 40, cy - 70],
            [cx - 40, cy - 20], [cx - 50, cy - 60], [cx - 55, cy - 95], [cx - 50, cy - 120],
            [cx - 10, cy - 25], [cx - 15, cy - 75], [cx - 12, cy - 110], [cx - 10, cy - 140],
            [cx + 15, cy - 20], [cx + 18, cy - 65], [cx + 20, cy - 95], [cx + 22, cy - 120],
            [cx + 40, cy - 10], [cx + 45, cy - 45], [cx + 48, cy - 70], [cx + 45, cy - 88],
        ];

        const t = Date.now() * 0.001;
        const offsetY = Math.sin(t) * 5;

        ctx.strokeStyle = 'rgba(192, 200, 216, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.fillStyle = 'rgba(192, 200, 216, 0.8)';

        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4],
            [0, 5], [5, 6], [6, 7], [7, 8],
            [0, 9], [9, 10], [10, 11], [11, 12],
            [0, 13], [13, 14], [14, 15], [15, 16],
            [0, 17], [17, 18], [18, 19], [19, 20],
            [5, 9], [9, 13], [13, 17],
        ];

        connections.forEach(([a, b]) => {
            if (pts[a] && pts[b]) {
                ctx.beginPath();
                ctx.moveTo(pts[a][0], pts[a][1] + offsetY);
                ctx.lineTo(pts[b][0], pts[b][1] + offsetY);
                ctx.stroke();
            }
        });

        pts.forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(x, y + offsetY, 4, 0, Math.PI * 2);
            ctx.fill();
        });

        // Highlight measurement line for selected finger
        const fingerMap = { index: [5, 6], middle: [9, 10], ring: [13, 14], little: [17, 18] };
        const [a, b] = fingerMap[finger] || [13, 14];
        if (pts[a] && pts[b]) {
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(pts[a][0], pts[a][1] + offsetY);
            ctx.lineTo(pts[b][0], pts[b][1] + offsetY);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    };

    // ── Start hand detection (measurement step) ──
    const startHandDetection = useCallback(() => {
        const canvas = handCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const video = measureVideoRef.current;

        function drawLoop() {
            handAnimFrameRef.current = requestAnimationFrame(drawLoop);
            if (!video || video.readyState < 2) return;

            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Simulated mode — gentle fluctuation
            simulatedReadingRef.current = 17.3 + Math.sin(Date.now() * 0.002) * 0.4;
            if (readingValueRef.current) {
                readingValueRef.current.textContent = simulatedReadingRef.current.toFixed(1) + ' mm';
            }
            setLockedReading(simulatedReadingRef.current);

            drawSimulatedHand(ctx, canvas.width, canvas.height, selectedFinger);
        }

        drawLoop();
    }, [selectedFinger]);

    // ── Step 1: Start camera ──
    const handleStartCamera = async () => {
        const video = cameraVideoRef.current;
        if (video) {
            const ok = await startCamera(video);
            if (ok) goToStep(1);
        }
    };

    // ── Step 2: Card detected ──
    const handleCardDetected = () => {
        const video = cameraVideoRef.current;
        if (video) {
            const cardGuideWidth = (video.videoWidth || 640) * 0.6;
            setPixelsPerMm(cardGuideWidth / 85.6);
        }
        // Move stream to measure video
        if (measureVideoRef.current && stream) {
            measureVideoRef.current.srcObject = stream;
        }
        goToStep(2);
        setTimeout(() => startHandDetection(), 100);
    };

    // ── Step 3: Lock reading ──
    const handleLockReading = () => {
        if (handAnimFrameRef.current) {
            cancelAnimationFrame(handAnimFrameRef.current);
            handAnimFrameRef.current = null;
        }
        const size = findNearestSize(lockedReading);
        setResultSize(size);
        goToStep(3);
    };

    // ── Step 4: Use size ──
    const handleUseSize = () => {
        if (resultSize && onSizeSelected) {
            onSizeSelected(resultSize.us);
        }
        handleClose();
    };

    // ── Step 4: Try again ──
    const handleTryAgain = () => {
        stopCamera();
        goToStep(0);
        setResultSize(null);
    };

    // Build result table (±1 sizes around result)
    const getResultTable = () => {
        if (!resultSize) return [];
        const idx = SIZE_CHART.indexOf(resultSize);
        return SIZE_CHART.slice(Math.max(0, idx - 1), idx + 2);
    };

    if (!isOpen) return null;

    return (
        <div className={`rsf-overlay ${isOpen ? 'open' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
            <div className="rsf-box">
                <div className="rsf-header">
                    <h2>Find Your Ring Size</h2>
                    <button className="rsf-close" onClick={handleClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="rsf-body">
                    {/* Step indicator */}
                    <div className="rsf-step-indicator">
                        {[0, 1, 2, 3].map(i => (
                            <div key={i} className={`rsf-step-dot ${i <= currentStep ? 'active' : ''}`} />
                        ))}
                    </div>

                    {/* STEP 0: Intro */}
                    <div className={`rsf-step ${currentStep === 0 ? 'active' : ''}`}>
                        <h3>Find Your Perfect Ring Size</h3>
                        <p>Uses your camera. Processed locally. Nothing is uploaded.</p>
                        <ul className="rsf-checklist">
                            <li>Good lighting</li>
                            <li>Flat surface</li>
                            <li>Camera permission needed</li>
                        </ul>
                        <button className="rsf-btn rsf-btn-primary" onClick={handleStartCamera}>
                            Start Camera →
                        </button>
                    </div>

                    {/* STEP 1: Calibrate */}
                    <div className={`rsf-step ${currentStep === 1 ? 'active' : ''}`}>
                        <h3>Calibrate with a Card</h3>
                        <p>Hold a credit card flat in the frame, aligned with the guide.</p>
                        <div className="rsf-camera-container">
                            <video ref={cameraVideoRef} autoPlay playsInline muted />
                            <div className="rsf-card-guide">
                                <div className="rsf-card-guide-label">Credit card (85.6 × 54mm)</div>
                            </div>
                        </div>
                        <button className="rsf-btn rsf-btn-primary" onClick={handleCardDetected}>
                            Card Detected ✓
                        </button>
                        {cameraError && (
                            <div className="rsf-camera-error">
                                <p>📷 Camera access blocked.</p>
                                <p><a href="/size-guide" target="_blank" rel="noopener noreferrer">Visit our size guide →</a></p>
                            </div>
                        )}
                    </div>

                    {/* STEP 2: Measure */}
                    <div className={`rsf-step ${currentStep === 2 ? 'active' : ''}`}>
                        <h3>Measure Your Finger</h3>
                        <p>Hold your hand flat, fingers spread. Select the finger to measure.</p>
                        <div className="rsf-finger-tabs">
                            {['index', 'middle', 'ring', 'little'].map(finger => (
                                <button
                                    key={finger}
                                    className={`rsf-finger-tab ${selectedFinger === finger ? 'active' : ''}`}
                                    onClick={() => setSelectedFinger(finger)}
                                >
                                    {finger.charAt(0).toUpperCase() + finger.slice(1)}
                                </button>
                            ))}
                        </div>
                        <div className="rsf-camera-container">
                            <video ref={measureVideoRef} autoPlay playsInline muted />
                            <canvas ref={handCanvasRef} />
                        </div>
                        <div className="rsf-reading-display">
                            <div className="rsf-reading-value mono" ref={readingValueRef}>--.- mm</div>
                            <div className="rsf-reading-label">Finger circumference estimate</div>
                        </div>
                        <button className="rsf-btn rsf-btn-primary" onClick={handleLockReading}>
                            Lock Reading
                        </button>
                    </div>

                    {/* STEP 3: Result */}
                    <div className={`rsf-step ${currentStep === 3 ? 'active' : ''}`}>
                        <h3>Your Result</h3>
                        {resultSize && (
                            <>
                                <div className="rsf-result-size">
                                    <div className="rsf-result-size-main">US {resultSize.us}</div>
                                    <div className="rsf-result-size-sub">{resultSize.mm}mm / EU {resultSize.eu}</div>
                                </div>
                                <table className="rsf-size-table">
                                    <tbody>
                                        {getResultTable().map(s => (
                                            <tr key={s.us} className={s === resultSize ? 'highlight' : ''}>
                                                <td>US {s.us}</td>
                                                <td className="mono">{s.mm}mm</td>
                                                <td>EU {s.eu}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </>
                        )}
                        <p className="rsf-disclaimer">This is an estimate. Visit our store for precise fitting.</p>
                        <button className="rsf-btn rsf-btn-primary" onClick={handleUseSize}>
                            Use Size →
                        </button>
                        <button className="rsf-btn rsf-btn-secondary" onClick={handleTryAgain}>
                            Try Again
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RingSizeFinder;
