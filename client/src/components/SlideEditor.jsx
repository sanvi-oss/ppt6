import React, { useState, useRef, useEffect, useCallback } from 'react';
import { usePresentation } from '../contexts/PresentationContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import ChartComponent from './ChartComponent';
import ChartRenderer from './ChartRenderer';
import TableComponent from './TableComponent';
import HeaderFooterModal from './HeaderFooterModal';
import ImageEditor from './ImageEditor';
import AdvancedTableEditor from './AdvancedTableEditor';
import TextFormattingRibbon from './TextFormattingRibbon';

const SlideEditor = ({ onTableSelect, onTableCellSelect, showGridlines = true, snapToGrid = false, zoomLevel = 100 }) => {
  const { slides, currentSlide, updateSlide, presentationMeta, setPresentationMeta, animationPreview, selectedAnimation, addSlide } = usePresentation();
  const { isDark } = useTheme();
  const { user } = useAuth();
  const [selectedElement, setSelectedElement] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [originalPosition, setOriginalPosition] = useState(null);
  const [showChartModal, setShowChartModal] = useState(false);
  const [editChartIndex, setEditChartIndex] = useState(null);
  const [showTableModal, setShowTableModal] = useState(false);
  const [showHeaderFooter, setShowHeaderFooter] = useState(false);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, elementId: null });
  const [elementClipboard, setElementClipboard] = useState(null);
  const [selectedBullet, setSelectedBullet] = useState(null);
  const [showBulletMenu, setShowBulletMenu] = useState(false);
  const [bulletMenuPosition, setBulletMenuPosition] = useState({ x: 0, y: 0 });
  const [showShapeMenu, setShowShapeMenu] = useState(false);
  const [shapeMenuPosition, setShapeMenuPosition] = useState({ x: 0, y: 0 });
  const [showIconMenu, setShowIconMenu] = useState(false);
  const [iconMenuPosition, setIconMenuPosition] = useState({ x: 0, y: 0 });
  const [selectedTableCell, setSelectedTableCell] = useState(null);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const titleRef = useRef(null);
  const contentRef = useRef(null);

  const slide = slides[currentSlide] || {};
  const layoutType = (slide.layoutMeta && slide.layoutMeta.type) || slide.layout || 'title-content';


  


  // Force re-render when layout changes
  useEffect(() => {
    setIsEditing(false);
    setSelectedElement(null);
  }, [layoutType, currentSlide]);

  // Global keyboard listener for Enter key to add new slide
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Check if Enter is pressed and not inside editable content
      const isInEditableContent = e.target.contentEditable === 'true' || 
                                 e.target.tagName === 'INPUT' || 
                                 e.target.tagName === 'TEXTAREA' ||
                                 e.target.closest('[contenteditable="true"]');
      
      if (e.key === 'Enter' && !isInEditableContent) {
        e.preventDefault();
        console.log('Enter pressed - adding new slide');
        addSlide('title-content'); // Direct call to addSlide
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [addSlide]);

  const getAnimationStyle = (target) => {
    if (!animationPreview.active) return { className: '', style: {} };
    const animations = animationPreview.animations || slide.animations || [];
    const animation = animations.find(a => a.target === target);
    if (!animation) return { className: '', style: {} };
    return {
      className: `animate-${animation.type}`,
      style: {
        '--animation-duration': `${animation.duration || 1000}ms`,
        '--animation-delay': `${animation.delay || 0}ms`
      }
    };
  };

  const updateElement = (elementId, updates, skipHistory = false) => {
    const elements = slide.elements || [];
    const updatedElements = elements.map(el =>
      el.id === elementId ? { ...el, ...updates } : el
    );
    updateSlide(currentSlide, { elements: updatedElements }, skipHistory);
  };

  const handleFormatChange = (formatOptions) => {
    if (selectedElement) {
      updateElement(selectedElement, formatOptions);
    }
  };

  const applyFormatToSelection = (command, value = null) => {
    if (document.getSelection().rangeCount > 0) {
      document.execCommand(command, false, value);
    }
  };

  const deleteElement = (elementId) => {
    const elements = slide.elements || [];
    const filteredElements = elements.filter(el => el.id !== elementId);
    updateSlide(currentSlide, { elements: filteredElements });
    setSelectedElement(null);
  };

  return (
    <div
      className="editor-wrapper h-[calc(100vh-80px)] overflow-y-scroll overflow-x-hidden bg-white dark:bg-black"
    >
      {/* Text Formatting Ribbon */}
      <TextFormattingRibbon 
        selectedElement={selectedElement}
        onFormatChange={handleFormatChange}
        applyFormatToSelection={applyFormatToSelection}
      />

      {/* Slide Canvas */}
      <div className="flex justify-center p-6">
        <div className="relative" style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}>
          <div
            className="slide-canvas relative overflow-hidden"
            style={{
              width: '960px',
              height: '540px',
              backgroundColor: slide.background || (isDark ? '#000000' : '#ffffff')
            }}
          >
            {/* Microsoft PowerPoint Exact Layouts */}
            {layoutType === 'blank' && (
              <div
                contentEditable
                suppressContentEditableWarning={true}
                className="absolute inset-4 text-lg outline-none cursor-text border-2 border-dashed border-gray-300 flex items-center justify-center"
                style={{ color: slide.textColor || '#374151' }}
                onBlur={(e) => updateSlide(currentSlide, { content: e.target.innerHTML })}
                onFocus={(e) => {
                  if (e.target.textContent === 'Click to add text') {
                    e.target.innerHTML = '';
                  }
                }}
              >
                {slide.content || 'Click to add text'}
              </div>
            )}

            {layoutType === 'title-content' && (
              <>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className={`absolute top-4 left-4 right-4 h-20 text-4xl font-bold text-center outline-none cursor-text border-2 border-dashed border-gray-300 flex items-center justify-center ${getAnimationStyle('title').className}`}
                  style={{ color: slide.textColor || '#1f2937', ...getAnimationStyle('title').style }}
                  onBlur={(e) => updateSlide(currentSlide, { title: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add title') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.title || 'Click to add title'}
                </div>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className={`absolute top-28 left-4 right-4 bottom-4 text-lg outline-none cursor-text border-2 border-dashed border-gray-300 p-4 ${getAnimationStyle('content').className}`}
                  style={{ color: slide.textColor || '#374151', ...getAnimationStyle('content').style }}
                  onBlur={(e) => updateSlide(currentSlide, { content: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add content') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.content || 'Click to add content'}
                </div>
              </>
            )}

            {layoutType === 'title-only' && (
              <div
                contentEditable
                suppressContentEditableWarning={true}
                className="absolute inset-4 text-5xl font-bold text-center outline-none cursor-text border-2 border-dashed border-gray-300 flex items-center justify-center"
                style={{ color: slide.textColor || '#1f2937' }}
                onBlur={(e) => updateSlide(currentSlide, { title: e.target.innerHTML })}
                onFocus={(e) => {
                  if (e.target.textContent === 'Click to add title') {
                    e.target.innerHTML = '';
                  }
                }}
              >
                {slide.title || 'Click to add title'}
              </div>
            )}

            {layoutType === 'content-only' && (
              <div
                contentEditable
                suppressContentEditableWarning={true}
                className="absolute inset-4 text-lg outline-none cursor-text border-2 border-dashed border-gray-300 p-4"
                style={{ color: slide.textColor || '#374151' }}
                onBlur={(e) => updateSlide(currentSlide, { content: e.target.innerHTML })}
                onFocus={(e) => {
                  if (e.target.textContent === 'Click to add content') {
                    e.target.innerHTML = '';
                  }
                }}
              >
                {slide.content || 'Click to add content'}
              </div>
            )}

            {layoutType === 'two-column' && (
              <>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-4 left-4 right-4 h-16 text-3xl font-bold text-center outline-none cursor-text border-2 border-dashed border-gray-300 flex items-center justify-center"
                  style={{ color: slide.textColor || '#1f2937' }}
                  onBlur={(e) => updateSlide(currentSlide, { title: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add title') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.title || 'Click to add title'}
                </div>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-24 left-4 right-1/2 bottom-4 mr-2 text-base outline-none cursor-text border-2 border-dashed border-gray-300 p-4"
                  style={{ color: slide.textColor || '#374151' }}
                  onBlur={(e) => updateSlide(currentSlide, { leftContent: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add content') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.leftContent || 'Click to add content'}
                </div>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-24 left-1/2 right-4 bottom-4 ml-2 text-base outline-none cursor-text border-2 border-dashed border-gray-300 p-4"
                  style={{ color: slide.textColor || '#374151' }}
                  onBlur={(e) => updateSlide(currentSlide, { rightContent: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add content') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.rightContent || 'Click to add content'}
                </div>
              </>
            )}

            {layoutType === 'comparison' && (
              <>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-4 left-4 right-4 h-16 text-3xl font-bold text-center outline-none cursor-text border-2 border-dashed border-gray-300 flex items-center justify-center"
                  style={{ color: slide.textColor || '#1f2937' }}
                  onBlur={(e) => updateSlide(currentSlide, { title: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add title') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.title || 'Click to add title'}
                </div>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-24 left-4 right-1/2 bottom-4 mr-2 text-base outline-none cursor-text border-2 border-dashed border-gray-300 p-4"
                  style={{ color: slide.textColor || '#374151' }}
                  onBlur={(e) => updateSlide(currentSlide, { leftContent: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add content') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.leftContent || 'Click to add content'}
                </div>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-24 left-1/2 right-4 bottom-4 ml-2 text-base outline-none cursor-text border-2 border-dashed border-gray-300 p-4"
                  style={{ color: slide.textColor || '#374151' }}
                  onBlur={(e) => updateSlide(currentSlide, { rightContent: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add content') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.rightContent || 'Click to add content'}
                </div>
              </>
            )}

            {layoutType === 'image-text' && (
              <>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-4 left-4 right-4 h-16 text-3xl font-bold text-center outline-none cursor-text border-2 border-dashed border-gray-300 flex items-center justify-center"
                  style={{ color: slide.textColor || '#1f2937' }}
                  onBlur={(e) => updateSlide(currentSlide, { title: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add title') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.title || 'Click to add title'}
                </div>
                <div className="absolute top-24 left-4 right-1/2 bottom-4 mr-2 border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-500 cursor-pointer">
                  <div className="text-center">
                    <div className="text-4xl mb-2">🖼️</div>
                    <div className="text-sm">Click to add image</div>
                  </div>
                </div>
                <div
                  contentEditable
                  suppressContentEditableWarning={true}
                  className="absolute top-24 left-1/2 right-4 bottom-4 ml-2 text-base outline-none cursor-text border-2 border-dashed border-gray-300 p-4"
                  style={{ color: slide.textColor || '#374151' }}
                  onBlur={(e) => updateSlide(currentSlide, { rightContent: e.target.innerHTML })}
                  onFocus={(e) => {
                    if (e.target.textContent === 'Click to add content') {
                      e.target.innerHTML = '';
                    }
                  }}
                >
                  {slide.rightContent || 'Click to add content'}
                </div>
              </>
            )}

            {/* Dynamic Elements */}
            {(slide.elements || []).map((element) => {
              if (element.type === 'image') {
                return (
                  <ImageEditor
                    key={element.id}
                    element={element}
                    onUpdate={(updates) => updateElement(element.id, updates)}
                    onDelete={() => deleteElement(element.id)}
                    isSelected={selectedElement === element.id}
                    onSelect={() => setSelectedElement(element.id)}
                  />
                );
              }

              const animStyle = getAnimationStyle(element.id);
              return (
                <div
                  key={animationPreview.active ? `animated-${element.id}` : element.id}
                  data-element-id={element.id}
                  className={`slide-element relative group ${selectedElement === element.id ? 'selected' : ''} ${animStyle.className} ${(element.type === 'shape' || element.type === 'icon') ? 'cursor-move' : ''}`}
                  style={{
                    position: 'absolute',
                    left: element.x,
                    top: element.y,
                    width: element.width,
                    height: element.height,
                    fontSize: element.fontSize,
                    fontFamily: element.fontFamily,
                    color: element.color,
                    backgroundColor: element.backgroundColor,
                    ...animStyle.style
                  }}
                  onClick={() => setSelectedElement(element.id)}
                  onMouseDown={(e) => {
                    if (element.type === 'shape' || element.type === 'icon') {
                      e.preventDefault();
                      const startX = e.clientX - element.x;
                      const startY = e.clientY - element.y;
                      
                      const handleMouseMove = (e) => {
                        updateElement(element.id, {
                          x: e.clientX - startX,
                          y: e.clientY - startY
                        });
                      };
                      
                      const handleMouseUp = () => {
                        document.removeEventListener('mousemove', handleMouseMove);
                        document.removeEventListener('mouseup', handleMouseUp);
                      };
                      
                      document.addEventListener('mousemove', handleMouseMove);
                      document.addEventListener('mouseup', handleMouseUp);
                    }
                  }}
                >
                  {element.type === 'textbox' && (
                    <div
                      contentEditable
                      spellCheck={true}
                      suppressContentEditableWarning={true}
                      className="w-full h-full outline-none p-1 cursor-text"
                      dangerouslySetInnerHTML={{ __html: element.content }}
                      onBlur={(e) => updateElement(element.id, { content: e.target.innerHTML })}
                      onKeyDown={(e) => {
                        // Handle Enter key for list continuation
                        if (e.key === 'Enter' && !e.ctrlKey) {
                          const selection = window.getSelection();
                          if (selection.rangeCount > 0) {
                            const range = selection.getRangeAt(0);
                            const text = e.target.textContent;
                            const cursorPos = range.startOffset;
                            const beforeCursor = text.substring(0, cursorPos);
                            const lastLine = beforeCursor.split('\n').pop();
                            
                            // Check if current line has list formatting
                            const bulletMatch = lastLine.match(/^(\u2022|\d+\.|[A-Z]\.|\u2605|\u2192)\s/);
                            if (bulletMatch) {
                              e.preventDefault();
                              const prefix = bulletMatch[1];
                              let nextPrefix = prefix;
                              
                              // Generate next list item
                              if (/\d+\./.test(prefix)) {
                                const num = parseInt(prefix) + 1;
                                nextPrefix = `${num}.`;
                              } else if (/[A-Z]\./.test(prefix)) {
                                const char = String.fromCharCode(prefix.charCodeAt(0) + 1);
                                nextPrefix = `${char}.`;
                              }
                              
                              const newText = `\n${nextPrefix} `;
                              range.deleteContents();
                              range.insertNode(document.createTextNode(newText));
                              range.collapse(false);
                              selection.removeAllRanges();
                              selection.addRange(range);
                            }
                          }
                        }
                        
                        // Prevent canvas shortcuts but allow typing and common editing shortcuts
                        if (e.ctrlKey || e.metaKey) {
                          if (!['a', 'c', 'v', 'x', 'z', 'y', 'b', 'i', 'u'].includes(e.key.toLowerCase())) {
                            e.stopPropagation();
                          }
                        }
                      }}
                    />
                  )}

                  {element.type === 'shape' && (
                    <svg className="w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                      {element.shapeType === 'rectangle' && (
                        <rect
                          x="0" y="0" width="100" height="100"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                          rx="2"
                        />
                      )}
                      {element.shapeType === 'circle' && (
                        <ellipse
                          cx="50" cy="50" rx="50" ry="50"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'triangle' && (
                        <polygon
                          points="50,10 90,90 10,90"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'arrow' && (
                        <polygon
                          points="10,40 60,40 60,20 90,50 60,80 60,60 10,60"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'diamond' && (
                        <polygon
                          points="50,10 90,50 50,90 10,50"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'star' && (
                        <polygon
                          points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'hexagon' && (
                        <polygon
                          points="25,10 75,10 90,50 75,90 25,90 10,50"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'heart' && (
                        <path
                          d="M50,85 C20,60 5,35 5,20 C5,10 15,5 25,10 C35,5 45,10 50,20 C55,10 65,5 75,10 C85,5 95,10 95,20 C95,35 80,60 50,85 Z"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'pentagon' && (
                        <polygon
                          points="50,10 90,35 75,85 25,85 10,35"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                      {element.shapeType === 'oval' && (
                        <ellipse
                          cx="50" cy="50" rx="45" ry="30"
                          fill={element.fill || '#F0A500'}
                          stroke={element.stroke || '#8a6d00'}
                          strokeWidth={element.strokeWidth || 2}
                        />
                      )}
                    </svg>
                  )}

                  {element.type === 'icon' && (
                    <div
                      className="w-full h-full flex items-center justify-center pointer-events-none"
                      style={{
                        fontSize: element.fontSize || 32,
                        color: element.color || '#F0A500'
                      }}
                    >
                      {element.content || '⭐'}
                    </div>
                  )}

                  {element.type === 'equation' && (
                    <div
                      className="w-full h-full flex items-center justify-center p-2 border-2 border-gray-300 bg-white rounded"
                      style={{
                        fontSize: element.fontSize,
                        fontFamily: element.fontFamily,
                        color: element.color,
                        backgroundColor: element.backgroundColor || '#ffffff'
                      }}
                    >
                      <div className="text-center p-2">
                        {element.content || 'E = mc²'}
                      </div>
                    </div>
                  )}

                  {element.type === 'chart' && (
                    <div className="w-full h-full border-2 border-gray-300 bg-white rounded overflow-hidden flex flex-col">
                      {element.title && (
                        <div className="text-center font-bold text-sm py-2 text-gray-800 border-b border-gray-200">
                          {element.title}
                        </div>
                      )}
                      <div className="flex-1 p-4 flex items-center justify-center min-h-0">
                        {(element.chartType === 'bar' || !element.chartType) && (
                          <div className="w-full h-full flex items-end justify-around">
                            {(element.data?.datasets?.[0]?.data || [30, 60, 45, 80]).map((value, i) => {
                              const maxValue = Math.max(...(element.data?.datasets?.[0]?.data || [30, 60, 45, 80]));
                              const barHeight = Math.max((value / maxValue) * 80, 8);
                              return (
                                <div key={i} className="flex flex-col items-center h-full justify-end">
                                  {element.options?.dataLabels && <div className="text-xs mb-1">{value}</div>}
                                  <div
                                    className="w-6 md:w-8 rounded-t transition-all"
                                    style={{ 
                                      height: `${barHeight}%`,
                                      backgroundColor: element.data?.datasets?.[0]?.color || '#3B82F6'
                                    }}
                                  />
                                  <span className="text-xs mt-2">{element.data?.labels?.[i] || `Q${i+1}`}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {element.chartType === 'line' && (
                          <svg className="w-full h-full max-w-full max-h-full" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid meet">
                            <defs>
                              <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor={element.data?.datasets?.[0]?.color || '#3B82F6'} stopOpacity="0.3" />
                                <stop offset="100%" stopColor={element.data?.datasets?.[0]?.color || '#3B82F6'} stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            <polyline
                              fill="none"
                              stroke={element.data?.datasets?.[0]?.color || '#3B82F6'}
                              strokeWidth="3"
                              points="20,80 60,40 100,60 140,20 180,50"
                            />
                            <circle cx="20" cy="80" r="4" fill={element.data?.datasets?.[0]?.color || '#3B82F6'} />
                            <circle cx="60" cy="40" r="4" fill={element.data?.datasets?.[0]?.color || '#3B82F6'} />
                            <circle cx="100" cy="60" r="4" fill={element.data?.datasets?.[0]?.color || '#3B82F6'} />
                            <circle cx="140" cy="20" r="4" fill={element.data?.datasets?.[0]?.color || '#3B82F6'} />
                            <circle cx="180" cy="50" r="4" fill={element.data?.datasets?.[0]?.color || '#3B82F6'} />
                          </svg>
                        )}
                        {element.chartType === 'pie' && (
                          <svg className="w-full h-full max-w-full max-h-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
                            <circle cx="50" cy="50" r="35" fill="#3B82F6" />
                            <path d="M 50 50 L 50 15 A 35 35 0 0 1 78.5 32 Z" fill="#10B981" />
                            <path d="M 50 50 L 78.5 32 A 35 35 0 0 1 78.5 68 Z" fill="#F59E0B" />
                            <path d="M 50 50 L 78.5 68 A 35 35 0 0 1 50 85 Z" fill="#EF4444" />
                          </svg>
                        )}
                        {element.chartType === 'doughnut' && (
                          <svg className="w-full h-full max-w-full max-h-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
                            <circle cx="50" cy="50" r="35" fill="none" stroke="#3B82F6" strokeWidth="12" strokeDasharray="55 165" />
                            <circle cx="50" cy="50" r="35" fill="none" stroke="#10B981" strokeWidth="12" strokeDasharray="44 176" strokeDashoffset="-55" />
                            <circle cx="50" cy="50" r="35" fill="none" stroke="#F59E0B" strokeWidth="12" strokeDasharray="33 187" strokeDashoffset="-99" />
                            <circle cx="50" cy="50" r="35" fill="none" stroke="#EF4444" strokeWidth="12" strokeDasharray="88 132" strokeDashoffset="-132" />
                          </svg>
                        )}
                      </div>
                      {element.options?.legend && element.data?.datasets && (
                        <div className="flex justify-center p-2 border-t border-gray-200 text-xs bg-gray-50">
                          {element.data.datasets.map((dataset, i) => (
                            <div key={i} className="flex items-center mx-2">
                              <div className="w-3 h-3 mr-1 rounded" style={{ backgroundColor: dataset.color || '#3B82F6' }} />
                              <span>{dataset.label}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {element.type === 'table' && (
                    <div className="w-full h-full border-2 border-gray-400 bg-white rounded overflow-hidden relative group">
                      {selectedElement === element.id && (
                        <>
                          <div className="absolute -top-8 left-0 flex gap-1 z-10">
                            {[
                              { name: 'Blue', header: '#3B82F6', alt: '#EBF4FF', border: '#2563EB' },
                              { name: 'Green', header: '#10B981', alt: '#ECFDF5', border: '#059669' },
                              { name: 'Orange', header: '#F59E0B', alt: '#FFFBEB', border: '#D97706' },
                              { name: 'Purple', header: '#8B5CF6', alt: '#F3E8FF', border: '#7C3AED' },
                              { name: 'Red', header: '#EF4444', alt: '#FEF2F2', border: '#DC2626' },
                              { name: 'Gray', header: '#6B7280', alt: '#F9FAFB', border: '#4B5563' }
                            ].map((theme) => (
                              <button
                                key={theme.name}
                                onClick={() => updateElement(element.id, { theme })}
                                className="w-6 h-6 rounded border-2 border-white shadow-sm hover:scale-110 transition-transform"
                                style={{ backgroundColor: theme.header }}
                                title={`${theme.name} theme`}
                              />
                            ))}
                          </div>
                          <div 
                            className="absolute -top-2 -left-2 w-4 h-4 bg-blue-500 rounded-full cursor-move opacity-75 hover:opacity-100"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const startX = e.clientX - element.x;
                              const startY = e.clientY - element.y;
                              
                              const handleMouseMove = (e) => {
                                updateElement(element.id, {
                                  x: e.clientX - startX,
                                  y: e.clientY - startY
                                });
                              };
                              
                              const handleMouseUp = () => {
                                document.removeEventListener('mousemove', handleMouseMove);
                                document.removeEventListener('mouseup', handleMouseUp);
                              };
                              
                              document.addEventListener('mousemove', handleMouseMove);
                              document.addEventListener('mouseup', handleMouseUp);
                            }}
                            title="Drag to move table"
                          />
                        </>
                      )}
                      <table className="w-full h-full border-collapse table-fixed">
                        <tbody>
                          {element.data?.map((row, rowIndex) => {
                            const theme = element.theme || { header: '#6B7280', alt: '#F9FAFB', border: '#4B5563' };
                            const isHeader = rowIndex === 0;
                            const isAltRow = rowIndex % 2 === 1;
                            return (
                              <tr key={rowIndex}>
                                {row.map((cell, colIndex) => (
                                  <td
                                    key={colIndex}
                                    className="border p-2 text-sm align-top"
                                    style={{
                                      width: `${100 / row.length}%`,
                                      minHeight: '30px',
                                      fontWeight: isHeader ? 'bold' : 'normal',
                                      backgroundColor: isHeader ? theme.header : (isAltRow ? theme.alt : '#ffffff'),
                                      color: isHeader ? '#ffffff' : '#000000',
                                      borderColor: theme.border
                                    }}
                                    contentEditable
                                    suppressContentEditableWarning={true}
                                    onBlur={(e) => {
                                      const newData = [...element.data];
                                      newData[rowIndex][colIndex] = e.target.textContent;
                                      updateElement(element.id, { data: newData });
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Tab') {
                                        e.preventDefault();
                                        const nextCell = e.target.parentElement.nextElementSibling?.children[colIndex] ||
                                                        e.target.parentElement.parentElement.children[rowIndex + 1]?.children[0];
                                        if (nextCell) {
                                          nextCell.focus();
                                        }
                                      }
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        const nextRow = e.target.parentElement.parentElement.children[rowIndex + 1];
                                        if (nextRow) {
                                          nextRow.children[colIndex].focus();
                                        }
                                      }
                                    }}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {selectedElement === element.id && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteElement(element.id);
                        }}
                        className="absolute -top-3 -right-3 w-7 h-7 bg-red-500 hover:bg-red-600 text-white text-lg font-medium transition-all duration-200 flex items-center justify-center z-10"
                        title="Delete element"
                      >
                        ✕
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showChartModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <ChartComponent onClose={() => setShowChartModal(false)} />
        </div>
      )}
    </div>
  );
};

export default SlideEditor;