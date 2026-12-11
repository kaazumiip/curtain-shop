import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from '../api/axios';
import { ChevronLeft, ShoppingBag, ArrowRight, Heart, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import BookMeasurementModal from '../components/BookMeasurementModal';

const ProductDetail = ({ products = [], onAddToCart, favorites, onToggleFavorite }) => {
  const { id } = useParams();
  const { t, language } = useLanguage();
  const cachedProduct = React.useMemo(() => products.find((p) => p._id === id) || null, [products, id]);
  const [product, setProduct] = useState(cachedProduct);
  const [loading, setLoading] = useState(!cachedProduct);
  const [isMeasurementOpen, setIsMeasurementOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState(null);
  const [isSizeDropdownOpen, setIsSizeDropdownOpen] = useState(false);
  const [selectedColorName, setSelectedColorName] = useState(null);
  const [selectedPoleColor, setSelectedPoleColor] = useState('Gold');
  const [selectedCascadeStyle, setSelectedCascadeStyle] = useState(null);
  const [totalPrice, setTotalPrice] = useState(0);
  const [fabricMeters, setFabricMeters] = useState("1");
  const [customWidth, setCustomWidth] = useState("1");
  const [customHeight, setCustomHeight] = useState("2.5");
  const [quantity, setQuantity] = useState(1);
  const [windowSizes, setWindowSizes] = useState([
    { id: 1, label: 'បង្អួចទី ១', width: '1', height: '2.5', quantity: 1 }
  ]);
  const galleryRef = React.useRef(null);
  const colorStripRef = React.useRef(null);

  const addWindowSize = () => {
    const nextIdx = windowSizes.length + 1;
    setWindowSizes(prev => [
      ...prev,
      { id: Date.now(), label: `បង្អួចទី ${nextIdx}`, width: '1', height: '2.5', quantity: 1 }
    ]);
  };

  const removeWindowSize = (id) => {
    if (windowSizes.length <= 1) return;
    setWindowSizes(prev => prev.filter(w => w.id !== id));
  };

  const updateWindowSize = (id, field, value) => {
    setWindowSizes(prev => prev.map(w => w.id === id ? { ...w, [field]: value } : w));
  };

  const [hardwareOptions, setHardwareOptions] = useState([]);
  const [loadingHardware, setLoadingHardware] = useState(true);

  const combinedHardwareOptions = React.useMemo(() => {
    const customList = product?.customOptions?.ringColors || [];
    const merged = [...hardwareOptions];
    customList.forEach(customItem => {
      if (customItem?.name && !merged.some(m => m.name === customItem.name)) {
        merged.push(customItem);
      }
    });
    return merged.length > 0 ? merged : [
      { name: 'Gold', color: '#d4af37' },
      { name: 'Silver', color: '#c0c0c0' },
      { name: 'Black', color: '#000000' }
    ];
  }, [hardwareOptions, product]);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`/products/${id}`);
        setProduct(res.data);
        setTotalPrice(res.data.price);

        if (res.data.customOptions?.sizeOptions?.length > 0) {
          setSelectedSize(res.data.customOptions.sizeOptions[0]);
        }
        if (res.data.customOptions?.cascadeOptions?.length > 0) {
          setSelectedCascadeStyle(res.data.customOptions.cascadeOptions[0]);
        }
      } catch (err) {
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };

    const fetchHardware = async () => {
      try {
        setLoadingHardware(true);
        const res = await axios.get('/hardware');
        
        // Process Hardware from Library + Product Custom Ring/Pole Colors
        const libraryHardware = res.data.map(h => ({
          name: h.name,
          imageUrl: h.ringImageUrl,
          poleImageUrl: h.poleImageUrl
        }));

        setHardwareOptions(libraryHardware);
        if (libraryHardware.length > 0) {
          setSelectedPoleColor(libraryHardware[0].name);
        }
      } catch (err) {
        console.error('Error fetching hardware:', err);
        // Fallback to defaults if API fails
        setHardwareOptions([
          { name: 'Gold', color: '#d4af37' },
          { name: 'Silver', color: '#c0c0c0' },
          { name: 'Black', color: '#000000' }
        ]);
      } finally {
        setLoadingHardware(false);
      }
    };

    fetchProduct();
    fetchHardware();
  }, [id]);

  const totalWindowsSubtotal = React.useMemo(() => {
    if (!product) return 0;
    const basePrice = Number(product.price) || 0;
    const isPole = product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole';

    return windowSizes.reduce((sum, w) => {
      const widthVal = parseFloat(w.width) || 0;
      const heightVal = parseFloat(w.height) || 0;
      const q = Math.max(1, parseInt(w.quantity) || 1);

      let itemCost = 0;
      if (isPole) {
        itemCost = basePrice * widthVal * q;
      } else if (product.category === 'Curtain' || product.category === 'Sheer Curtain' || product.category === 'Valance') {
        const excessHeight = heightVal > 2.5 ? (heightVal - 2.5) : 0;
        const heightMultiplier = 1 + excessHeight;
        itemCost = basePrice * widthVal * heightMultiplier * q;
      } else {
        itemCost = basePrice * widthVal * heightVal * q;
      }
      return sum + itemCost;
    }, 0);
  }, [product, windowSizes]);

  const totalWindowsQuantity = React.useMemo(() => {
    return windowSizes.reduce((sum, w) => sum + (Math.max(1, parseInt(w.quantity) || 1)), 0);
  }, [windowSizes]);

  useEffect(() => {
    if (!product) return;
    let basePrice = Number(product.price);
    
    if (((product.category === 'Curtain' || product.category === 'Sheer Curtain') && !product.isReadyMade) || product.category === 'Valance' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole')) {
      setTotalPrice(totalWindowsSubtotal.toFixed(2));
    } else if (product.category === 'Fabric' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'tassel')) {
      const meters = parseFloat(fabricMeters) || 0;
      setTotalPrice((basePrice * meters * quantity).toFixed(2));
    } else if (selectedSize) {
      setTotalPrice((Number(selectedSize.price) * quantity).toFixed(2));
    } else {
      setTotalPrice((basePrice * quantity).toFixed(2));
    }
  }, [product, selectedSize, fabricMeters, quantity, totalWindowsSubtotal]);

  if (loading) return <div style={{ padding: '100px', textAlign: 'center', letterSpacing: '4px' }}>LOADING PRODUCT...</div>;
  if (!product) return <div style={{ padding: '100px', textAlign: 'center' }}>Item not found.</div>;

  return (
    <div style={{ padding: '24px 16px 80px', maxWidth: '1240px', margin: '0 auto', boxSizing: 'border-box' }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#999', textDecoration: 'none', fontSize: '0.8rem', marginBottom: '28px' }}>
        <ChevronLeft size={16} />
        {t('back_to_collection')}
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '48px', alignItems: 'start' }} className="mobile-stack">
        <div style={{ 
          backgroundColor: '#f9f9f9', 
          borderRadius: '24px', 
          overflow: 'hidden', 
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: '15px'
        }}>
          {/* Main Display Gallery with Centered Prev / Next Buttons */}
          <div style={{ position: 'relative', width: '100%' }}>
            <div 
              ref={galleryRef}
              className="no-scrollbar mobile-gallery-height"
              style={{ 
                width: '100%',
                height: '550px',
                overflowX: 'auto',
                display: 'flex',
                scrollSnapType: 'x mandatory',
                WebkitOverflowScrolling: 'touch',
                scrollBehavior: 'smooth'
              }}
            >
              {(() => {
                const generalImgs = (Array.isArray(product.galleryImages) && product.galleryImages.length > 0
                  ? product.galleryImages
                  : (product.imageUrl && !(product.images || []).some((im) => im.url === product.imageUrl) ? [product.imageUrl] : [])
                ).map((url) => ({ url, color: '' }));
                const allDisplayImgs = [...generalImgs, ...(product.images || [])];
                const finalImgs = allDisplayImgs.length > 0 ? allDisplayImgs : [{ url: product.imageUrl || 'https://via.placeholder.com/600x800?text=No+Image', color: '' }];
                return finalImgs.map((img, idx) => (
                  <img 
                    key={idx}
                    src={img.url} 
                    alt={`${product.name} - ${idx}`} 
                    style={{ 
                      minWidth: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      scrollSnapAlign: 'start',
                      transition: 'opacity 0.3s ease',
                      backgroundColor: '#f9f9f9'
                    }} 
                  />
                ));
              })()}
            </div>

            {((Array.isArray(product.galleryImages) ? product.galleryImages.length : 0) + (Array.isArray(product.images) ? product.images.length : 0)) > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => {
                    if (galleryRef.current) {
                      galleryRef.current.scrollBy({ left: -galleryRef.current.offsetWidth, behavior: 'smooth' });
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    border: '1px solid rgba(15,23,42,0.12)',
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    color: '#0f172a',
                    fontSize: '1.4rem',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                    zIndex: 5
                  }}
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => {
                    if (galleryRef.current) {
                      galleryRef.current.scrollBy({ left: galleryRef.current.offsetWidth, behavior: 'smooth' });
                    }
                  }}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    border: '1px solid rgba(15,23,42,0.12)',
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    color: '#0f172a',
                    fontSize: '1.4rem',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                    zIndex: 5
                  }}
                >
                  ›
                </button>
              </>
            )}
          </div>

          {/* Indicator Dots */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            gap: '8px', 
            padding: '10px' 
          }}>
            {(product.images || []).map((_, i) => (
              <div key={i} style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#000', opacity: 0.2 }}></div>
            ))}
          </div>

          {/* Color / Model Selector Strip right under the Product Picture Catalogue (images + text-only colors) */}
          {((product.images && product.images.length > 1) || (product.customOptions?.colorOptions?.length > 0)) && (() => {
            const galleryUrlSet = new Set(Array.isArray(product.galleryImages) ? product.galleryImages : []);
            const generalCount = Array.isArray(product.galleryImages) && product.galleryImages.length > 0
              ? product.galleryImages.length
              : (product.imageUrl && !(product.images || []).some((im) => im.url === product.imageUrl) ? 1 : 0);
            const uniqueModels = [];
            const seen = new Set();
            (product.images || []).forEach((img, idx) => {
              // Never treat a display-only image (without a color tag) as a color variant
              if (!img.color?.trim() && galleryUrlSet.has(img.url)) return;
              const label = (img.color || '').trim() || `ម៉ូដទី ${uniqueModels.length + 1}`;
              if (!seen.has(label)) {
                seen.add(label);
                uniqueModels.push({ label, url: img.url, firstIdx: generalCount + idx });
              }
            });
            (product.customOptions?.colorOptions || []).forEach((c) => {
              const label = (typeof c === 'string' ? c : c?.name || '').trim();
              if (label && !seen.has(label)) {
                seen.add(label);
                uniqueModels.push({ label, url: null, firstIdx: -1 });
              }
            });
            if (uniqueModels.length <= 1 && !product.customOptions?.colorOptions?.length) return null;
            return (
              <div style={{ padding: '10px 14px 14px', backgroundColor: '#ffffff', borderTop: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '8px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: '800', color: '#334155' }}>
                    ជ្រើសរើសពណ៌ / ម៉ូដ (Select Color / Model){selectedColorName ? `: ${selectedColorName}` : ''}
                  </div>
                  {uniqueModels.length > 3 && (
                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                      <button
                        type="button"
                        aria-label="Scroll colors left"
                        onClick={() => colorStripRef.current?.scrollBy({ left: -220, behavior: 'smooth' })}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          fontSize: '1.1rem',
                          fontWeight: '700',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer'
                        }}
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        aria-label="Scroll colors right"
                        onClick={() => colorStripRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          fontSize: '1.1rem',
                          fontWeight: '700',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer'
                        }}
                      >
                        ›
                      </button>
                    </div>
                  )}
                </div>
                <div ref={colorStripRef} className="no-scrollbar" style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px', alignItems: 'center', scrollBehavior: 'smooth' }}>
                  {uniqueModels.map((model) => {
                    const isSelected = selectedColorName === model.label;
                    if (!model.url) {
                      return (
                        <button
                          key={model.label}
                          type="button"
                          onClick={() => setSelectedColorName(model.label)}
                          style={{
                            flexShrink: 0,
                            padding: '10px 16px',
                            borderRadius: '12px',
                            border: isSelected ? '2.5px solid #0f172a' : '1.5px solid #cbd5e1',
                            backgroundColor: isSelected ? '#0f172a' : '#ffffff',
                            color: isSelected ? '#ffffff' : '#0f172a',
                            fontSize: '0.84rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {model.label}
                        </button>
                      );
                    }
                    return (
                      <button
                        key={model.label}
                        type="button"
                        onClick={() => {
                          setSelectedColorName(model.label);
                          if (model.firstIdx >= 0 && galleryRef.current) {
                            galleryRef.current.scrollTo({
                              left: model.firstIdx * galleryRef.current.offsetWidth,
                              behavior: 'smooth'
                            });
                          }
                        }}
                        style={{
                          position: 'relative',
                          flexShrink: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px',
                          borderRadius: '14px',
                          border: isSelected ? '2.5px solid #0f172a' : '1.5px solid #e2e8f0',
                          backgroundColor: isSelected ? '#f8fafc' : '#ffffff',
                          cursor: 'pointer',
                          width: 'clamp(78px, 10vw, 106px)'
                        }}
                      >
                        <img
                          src={model.url}
                          alt={model.label}
                          style={{ width: 'clamp(66px, 8.5vw, 92px)', height: 'clamp(66px, 8.5vw, 92px)', objectFit: 'cover', borderRadius: '10px' }}
                        />
                        <span style={{
                          fontSize: '0.76rem',
                          fontWeight: isSelected ? '800' : '600',
                          color: isSelected ? '#0f172a' : '#64748b',
                          maxWidth: '94px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {model.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {(product.category === 'Curtain' || product.category === 'Sheer Curtain') && (
            <div style={{ padding: '8px 14px 12px', backgroundColor: '#ffffff' }}>
              <span style={{
                display: 'inline-block',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                padding: '8px 16px',
                borderRadius: '50px',
                fontSize: '0.78rem',
                fontWeight: '800',
                color: '#0f172a'
              }}>
                ✓ {t('pole_included')}
              </span>
            </div>
          )}
        </div>

        <div>
          <span style={{ fontSize: '0.85rem', letterSpacing: '1.5px', color: 'var(--accent-pink)', fontWeight: '800', textTransform: 'uppercase' }}>
            {product.category === 'Ready-Made Curtain' ? 'វាំងននស្រាប់' : t(product.category.toLowerCase().replace(' ', '_'))}
          </span>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '20px 0' }}>
            <h1 className="serif" style={{ fontSize: '2.5rem', margin: 0 }}>
              {language === 'kh' && product.nameKh ? product.nameKh : product.name}
            </h1>
            <button 
              onClick={() => onToggleFavorite(product)}
              style={{ background: 'none', border: 'none', padding: '10px', cursor: 'pointer', transition: 'transform 0.2s ease' }}
            >
              <Heart 
                size={32} 
                color={favorites.some(f => f._id === product._id) ? '#ff4d4d' : '#ccc'} 
                fill={favorites.some(f => f._id === product._id) ? '#ff4d4d' : 'transparent'} 
              />
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <span style={{ fontSize: '1.65rem', fontWeight: '900', color: Number(product.originalPrice) > Number(product.price) ? '#dc2626' : '#0f172a' }}>
              ${totalPrice}
            </span>

            {Number(product.originalPrice) > Number(product.price) && (
              <>
                <span style={{ fontSize: '1.1rem', color: '#94a3b8', textDecoration: 'line-through', fontWeight: '600' }}>
                  ${Number(product.originalPrice).toFixed(2)}
                </span>
                <span style={{ backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', padding: '3px 10px', borderRadius: '50px', fontSize: '0.75rem', fontWeight: '800' }}>
                  បញ្ចុះតម្លៃ -{Math.round(((Number(product.originalPrice) - Number(product.price)) / Number(product.originalPrice)) * 100)}%
                </span>
              </>
            )}

            {['Curtain', 'Valance', 'Accessories'].includes(product.category) && (
              <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>
                (${Number(product.price).toFixed(2)} / {
                  product.category === 'Accessories' 
                    ? (product.subCategory?.toLowerCase() === 'pole' ? (language === 'kh' ? 'ម៉ែត្រប្រវែង' : 'meter') : (language === 'kh' ? 'គ្រឿង' : 'unit'))
                    : (language === 'kh' ? 'ម៉ែត្រទទឹង (កម្ពស់ ≤ 2.5m)' : 'meter width (height ≤ 2.5m)')
                })
              </span>
            )}
            {(product.category === 'Fabric' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'tassel')) && (
              <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>
                (${Number(product.price).toFixed(2)} / ម៉ែត្រ)
              </span>
            )}
          </div>

          {/* Stock Status Indicator */}
          <div style={{ marginBottom: '14px' }}>
            {Number(product.stock) > 0 ? (
              <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '50px', backgroundColor: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', fontSize: '0.78rem', fontWeight: '700' }}>
                ក្នុងស្តុក៖ {product.stock}
              </span>
            ) : (
              <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '50px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', fontSize: '0.78rem', fontWeight: '800' }}>
                អស់ពីស្តុក (Out of Stock)
              </span>
            )}
          </div>
          
          <div style={{ width: '100%', height: '1px', backgroundColor: '#f0f0f0', marginBottom: '30px', marginTop: '30px' }}></div>
          
          {(product.descriptionKh || product.description) && (
            <p style={{ color: '#666', lineHeight: '1.8', marginBottom: '30px', fontSize: '1rem' }}>
              {(language === 'kh' && product.descriptionKh) ? product.descriptionKh : product.description}
            </p>
          )}

          {/* Color selector is shown at the top under the main product gallery */}

          {(product.category === 'Fabric' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'tassel')) && (
            <div style={{ marginBottom: '30px' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: '800', display: 'block', marginBottom: '10px' }}>
                {language === 'kh' ? 'ចំនួនម៉ែត្រដែលត្រូវការ' : (t('meters_needed') || 'Meters Needed')}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <input 
                  type="number" 
                  min="0.1" 
                  step="0.1"
                  value={fabricMeters}
                  onChange={(e) => setFabricMeters(e.target.value)}
                  style={{ 
                    padding: '15px', 
                    borderRadius: '15px', 
                    border: '1px solid #eee', 
                    width: '100px',
                    textAlign: 'center',
                    fontWeight: '800',
                    outline: 'none'
                  }}
                />
                <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{language === 'kh' ? 'ម៉ែត្រ' : 'Meters'}</span>
              </div>
            </div>
          )}

          {/* Visual Curtain Dimension Guide (Khmer) for Custom, Sheer & Ready-Made Curtains */}
          {(product.category === 'Curtain' || product.category === 'Sheer Curtain' || product.category === 'Ready-Made Curtain') && (
            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '16px',
              marginBottom: '20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ fontSize: '0.78rem', fontWeight: '800', color: '#334155' }}>
                របៀបមើលទំហំវាំងនន (ទទឹង និង កម្ពស់/បណ្ដោយ)
              </span>
              <svg viewBox="0 0 320 210" style={{ width: '100%', maxWidth: '280px', height: 'auto' }} xmlns="http://www.w3.org/2000/svg">
                {/* Curtain Rod */}
                <line x1="25" y1="38" x2="250" y2="38" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="25" cy="38" r="4.5" fill="#64748b" />
                <circle cx="250" cy="38" r="4.5" fill="#64748b" />

                {/* Left Curtain Panel */}
                <rect x="38" y="42" width="46" height="148" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
                <line x1="50" y1="42" x2="50" y2="190" stroke="#e2e8f0" strokeWidth="1.2" />
                <line x1="62" y1="42" x2="62" y2="190" stroke="#e2e8f0" strokeWidth="1.2" />
                <line x1="74" y1="42" x2="74" y2="190" stroke="#e2e8f0" strokeWidth="1.2" />

                {/* Window Frame Behind */}
                <rect x="92" y="55" width="38" height="90" fill="none" stroke="#e2e8f0" strokeWidth="1.5" />
                <line x1="111" y1="55" x2="111" y2="145" stroke="#e2e8f0" strokeWidth="1.2" />
                <line x1="92" y1="100" x2="130" y2="100" stroke="#e2e8f0" strokeWidth="1.2" />

                {/* Right Curtain Panel (Main Measured Panel) */}
                <rect x="136" y="42" width="96" height="148" rx="3" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
                <line x1="155" y1="42" x2="155" y2="95" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="175" y1="42" x2="175" y2="95" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="195" y1="42" x2="195" y2="95" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="215" y1="42" x2="215" y2="95" stroke="#cbd5e1" strokeWidth="1.2" />

                {/* Width Arrow (Top - Full Window Width) */}
                <line x1="38" y1="24" x2="38" y2="42" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="232" y1="24" x2="232" y2="42" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="42" y1="26" x2="228" y2="26" stroke="#0f172a" strokeWidth="1.6" />
                <polygon points="38,26 45,22 45,30" fill="#0f172a" />
                <polygon points="232,26 225,22 225,30" fill="#0f172a" />
                <text x="135" y="17" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="800" fontFamily="'Noto Sans Khmer', sans-serif">
                  ទទឹង (Width)
                </text>

                {/* Height / Length Arrow (Right) */}
                <line x1="232" y1="42" x2="264" y2="42" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="232" y1="190" x2="264" y2="190" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="258" y1="46" x2="258" y2="186" stroke="#0f172a" strokeWidth="1.6" />
                <polygon points="258,42 254,49 262,49" fill="#0f172a" />
                <polygon points="258,190 254,183 262,183" fill="#0f172a" />
                <text x="272" y="112" fill="#0f172a" fontSize="11.5" fontWeight="800" fontFamily="'Noto Sans Khmer', sans-serif">
                  កម្ពស់ /
                </text>
                <text x="272" y="128" fill="#0f172a" fontSize="11.5" fontWeight="800" fontFamily="'Noto Sans Khmer', sans-serif">
                  បណ្ដោយ
                </text>
                <text x="272" y="142" fill="#64748b" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
                  (Height)
                </text>
              </svg>
            </div>
          )}

          {(((product.category === 'Curtain' || product.category === 'Sheer Curtain') && !product.isReadyMade) || product.category === 'Valance' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole')) && (
            <div style={{ marginBottom: '40px' }}>
              {/* Clear Pricing Instruction Callout Banner */}
              {['Curtain', 'Sheer Curtain', 'Valance'].includes(product.category) && (
                <div style={{
                  backgroundColor: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: '14px',
                  padding: '12px 14px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  boxShadow: '0 2px 8px rgba(34, 197, 94, 0.08)',
                  width: '100%',
                  boxSizing: 'border-box'
                }}>
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.95rem',
                    fontWeight: '900',
                    flexShrink: 0,
                    marginTop: '2px'
                  }}>
                    💡
                  </div>
                  <div style={{ fontSize: '0.85rem', lineHeight: '1.65', color: '#166534', flex: 1, minWidth: 0, wordBreak: 'break-word' }}>
                    <strong style={{ display: 'block', fontSize: '0.9rem', marginBottom: '4px', color: '#14532d' }}>
                      {language === 'kh' ? 'របៀបគិតតម្លៃកាត់ដេរវាំងនន (Curtain Pricing Guide):' : 'How Curtain Pricing Works:'}
                    </strong>
                    {language === 'kh' ? (
                      <>
                        • <strong>តម្លៃគិតតាមម៉ែត្រទទឹង៖</strong> កម្ពស់ស្តង់ដារក្រោម ឬស្មើ <strong>2.5 ម៉ែត្រ គឺឥតគិតថ្លៃកម្ពស់ (Free Height)</strong>!
                        <br />
                        • ប្រសិនបើបង្អួចរបស់អ្នកមានកម្ពស់ខ្ពស់លើសពី 2.5 ម៉ែត្រ ទើបប្រព័ន្ធគិតតម្លៃបន្ថែមតាមចំនួនម៉ែត្រដែលលើសជាក់ស្តែង។
                      </>
                    ) : (
                      <>
                        • <strong>Price is calculated per meter of width:</strong> Standard height up to <strong>2.5 meters is completely FREE (Included)</strong>!
                        <br />
                        • If your window height exceeds 2.5 meters, only the extra height above 2.5m is added proportionally.
                      </>
                    )}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '800', margin: 0, color: '#0f172a' }}>
                  {language === 'kh' ? 'បញ្ជីទំហំតាមបង្អួចនីមួយៗ' : 'Window Dimensions List'}
                </label>
                <button
                  type="button"
                  onClick={addWindowSize}
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '6px 14px',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                >
                  <Plus size={14} />
                  <span>{language === 'kh' ? '+ បន្ថែមទំហំបង្អួចមួយទៀត' : '+ Add Another Window'}</span>
                </button>
              </div>

              {/* Window Cards List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {windowSizes.map((win, idx) => {
                  const widthVal = parseFloat(win.width) || 0;
                  const heightVal = parseFloat(win.height) || 0;
                  const q = Math.max(1, parseInt(win.quantity) || 1);
                  const isPole = product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole';
                  const excessHeight = heightVal > 2.5 ? (heightVal - 2.5) : 0;
                  const heightMultiplier = 1 + excessHeight;
                  const winCost = isPole
                    ? (Number(product.price) * widthVal * q).toFixed(2)
                    : (product.category === 'Curtain' || product.category === 'Valance')
                      ? (Number(product.price) * widthVal * heightMultiplier * q).toFixed(2)
                      : (Number(product.price) * widthVal * heightVal * q).toFixed(2);
                  const area = (widthVal * heightVal).toFixed(2);

                  return (
                    <div
                      key={win.id}
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '16px',
                        position: 'relative'
                      }}
                    >
                      {/* Window Header Row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.78rem', backgroundColor: '#0f172a', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontWeight: '800' }}>
                            #{idx + 1}
                          </span>
                          <input
                            value={win.label}
                            onChange={(e) => updateWindowSize(win.id, 'label', e.target.value)}
                            placeholder={`បង្អួចទី ${idx + 1}`}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              fontWeight: '700',
                              fontSize: '0.88rem',
                              color: '#0f172a',
                              outline: 'none',
                              width: '180px'
                            }}
                          />
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '0.92rem', fontWeight: '800', color: '#0f172a' }}>
                            ${winCost}
                          </span>
                          {windowSizes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeWindowSize(win.id)}
                              title="លុបទំហំនេះ"
                              style={{
                                border: 'none',
                                background: '#fee2e2',
                                color: '#ef4444',
                                borderRadius: '6px',
                                padding: '4px 8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Inputs Row: Width, Height, Quantity */}
                      <div style={{ display: 'grid', gridTemplateColumns: isPole ? '1fr 1fr' : '1fr 1fr 1fr', gap: '12px' }}>
                        <div>
                          <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700', display: 'block', marginBottom: '4px' }}>
                            {isPole ? (language === 'kh' ? 'ប្រវែង (ម៉ែត្រ)' : 'Length (m)') : (language === 'kh' ? 'ទទឹង (ម៉ែត្រ)' : 'Width (m)')}
                          </span>
                          <input
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={win.width}
                            onChange={(e) => updateWindowSize(win.id, 'width', e.target.value)}
                            style={{
                              width: '100%',
                              padding: '10px',
                              borderRadius: '10px',
                              border: '1px solid #cbd5e1',
                              backgroundColor: '#fff',
                              textAlign: 'center',
                              fontWeight: '700',
                              fontSize: '0.9rem',
                              outline: 'none',
                              boxSizing: 'border-box'
                            }}
                          />
                        </div>

                        {!isPole && (
                          <div>
                            <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700', display: 'block', marginBottom: '4px' }}>
                              {language === 'kh' ? 'កម្ពស់ (ម៉ែត្រ)' : 'Height (m)'}
                            </span>
                            <input
                              type="number"
                              min="0.1"
                              step="0.1"
                              value={win.height}
                              onChange={(e) => updateWindowSize(win.id, 'height', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '10px',
                                borderRadius: '10px',
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#fff',
                                textAlign: 'center',
                                fontWeight: '700',
                                fontSize: '0.9rem',
                                outline: 'none',
                                boxSizing: 'border-box'
                              }}
                            />
                            <div style={{ marginTop: '5px', textAlign: 'center' }}>
                              {heightVal <= 2.5 ? (
                                <span style={{ display: 'inline-block', fontSize: '0.66rem', fontWeight: '800', color: '#16a34a', backgroundColor: '#dcfce7', padding: '2px 7px', borderRadius: '6px' }}>
                                  {language === 'kh' ? 'ឥតគិតថ្លៃ (≤2.5m)' : 'Free (≤2.5m)'}
                                </span>
                              ) : (
                                <span style={{ display: 'inline-block', fontSize: '0.66rem', fontWeight: '800', color: '#b45309', backgroundColor: '#fef3c7', padding: '2px 7px', borderRadius: '6px' }}>
                                  {language === 'kh' ? `+លើស ${(heightVal - 2.5).toFixed(2)}m` : `+${(heightVal - 2.5).toFixed(2)}m`}
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        <div>
                          <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700', display: 'block', marginBottom: '4px' }}>
                            {language === 'kh' ? 'ចំនួន (គ្រឿង)' : 'Qty'}
                          </span>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            backgroundColor: '#fff',
                            borderRadius: '10px',
                            border: '1px solid #cbd5e1',
                            height: '42px',
                            overflow: 'hidden'
                          }}>
                            <button
                              type="button"
                              onClick={() => updateWindowSize(win.id, 'quantity', Math.max(1, (win.quantity || 1) - 1))}
                              style={{ width: '32px', height: '100%', border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: '800' }}
                            >-</button>
                            <input
                              type="number"
                              min="1"
                              value={win.quantity}
                              onChange={(e) => updateWindowSize(win.id, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                              style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'center', fontWeight: '800', outline: 'none', fontSize: '0.88rem' }}
                            />
                            <button
                              type="button"
                              onClick={() => updateWindowSize(win.id, 'quantity', (win.quantity || 1) + 1)}
                              style={{ width: '32px', height: '100%', border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: '800' }}
                            >+</button>
                          </div>
                        </div>
                      </div>

                      {/* Item sub-calc note */}
                      <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '8px', lineHeight: '1.5' }}>
                        {isPole ? (
                          `* ${widthVal}m × $${product.price}/m ${q > 1 ? `× ${q} គ្រឿង ` : ''}= $${winCost}`
                        ) : (product.category === 'Curtain' || product.category === 'Valance') ? (
                          heightVal <= 2.5 ? (
                            language === 'kh' 
                              ? `* ${widthVal}m (ទទឹង) × $${product.price} ${q > 1 ? `× ${q} គ្រឿង ` : ''}= $${winCost} (កម្ពស់ ${heightVal}m ≤ 2.5m មិនគិតបន្ថែម)`
                              : `* ${widthVal}m (Width) × $${product.price} ${q > 1 ? `× ${q} Qty ` : ''}= $${winCost} (Height ${heightVal}m ≤ 2.5m included free)`
                          ) : (
                            language === 'kh'
                              ? `* ${widthVal}m (ទទឹង) × $${product.price} + លើសកម្ពស់ ${excessHeight.toFixed(2)}m (+${((excessHeight) * 100).toFixed(0)}%) ${q > 1 ? `× ${q} គ្រឿង ` : ''}= $${winCost}`
                              : `* ${widthVal}m (Width) × $${product.price} + Excess height ${excessHeight.toFixed(2)}m (+${((excessHeight) * 100).toFixed(0)}%) ${q > 1 ? `× ${q} Qty ` : ''}= $${winCost}`
                          )
                        ) : (
                          `* ${widthVal}m × ${heightVal}m = ${area}m² × $${product.price}/m² ${q > 1 ? `× ${q} គ្រឿង` : ''} = $${winCost}`
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Subtotal Summary of all windows */}
              <div style={{
                marginTop: '12px',
                padding: '12px 16px',
                backgroundColor: '#f1f5f9',
                borderRadius: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px'
              }}>
                <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#334155' }}>
                  {language === 'kh' ? `សរុបទាំងអស់៖ ${windowSizes.length} បង្អួច (${totalWindowsQuantity} គ្រឿង)` : `Total: ${windowSizes.length} Windows (${totalWindowsQuantity} Units)`}
                </span>
                <span style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0f172a' }}>
                  ${totalWindowsSubtotal.toFixed(2)}
                </span>
              </div>

              {/* Free Home Measurement Booking Button */}
              <div style={{ marginTop: '14px', padding: '12px 16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.8rem', color: '#334155', fontWeight: '600' }}>
                  មិនច្បាស់ទំហំបង្អួចមែនទេ?
                </span>
                <button
                  type="button"
                  onClick={() => setIsMeasurementOpen(true)}
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '50px',
                    padding: '7px 16px',
                    fontSize: '0.76rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    fontFamily: "'Poppins', 'Noto Sans Khmer', 'Kdam Thmor Pro', sans-serif"
                  }}
                >
                  ណាត់ជាងចុះវាស់វែងដល់ផ្ទះ (ឥតគិតថ្លៃ) &gt;
                </button>
              </div>
            </div>
          )}

          {/* Standalone Quantity Selector for non-Curtain products */}
          {/* Fixed Size & Price Badge (when product has fixedDimensions and no sizeOptions dropdown) */}
          {(!product.customOptions?.sizeOptions || product.customOptions.sizeOptions.length === 0) && product.fixedDimensions && (
            <div style={{ marginBottom: '26px', maxWidth: '400px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: '800', display: 'block', marginBottom: '10px', color: '#0f172a' }}>
                ទំហំផលិតផល (Size)
              </label>
              <div style={{
                width: '100%',
                padding: '13px 16px',
                borderRadius: '14px',
                border: '1.5px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px'
              }}>
                <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#0f172a' }}>
                  {product.fixedDimensions}
                </span>
                <span style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#dcfce7',
                  color: '#15803d',
                  fontSize: '0.86rem',
                  fontWeight: '800'
                }}>
                  ${Number(product.price || 0).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Custom Styled Size & Price Dropdown (Ready-Made Curtain, Bed Sheet, Pillow Case, etc.) */}
          {product.customOptions?.sizeOptions?.length > 0 && (() => {
            const currentSize = selectedSize || product.customOptions.sizeOptions[0];
            return (
              <div style={{ marginBottom: '26px', position: 'relative', maxWidth: '400px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '800', display: 'block', marginBottom: '10px', color: '#0f172a' }}>
                  ជ្រើសរើសទំហំ (Select Size)
                </label>
                <button
                  type="button"
                  onClick={() => setIsSizeDropdownOpen((prev) => !prev)}
                  style={{
                    width: '100%',
                    padding: '13px 16px',
                    borderRadius: '14px',
                    border: isSizeDropdownOpen ? '2px solid #0f172a' : '1.5px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#0f172a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)'
                  }}
                >
                  <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#0f172a' }}>
                    {currentSize?.name}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      backgroundColor: '#dcfce7',
                      color: '#15803d',
                      fontSize: '0.86rem',
                      fontWeight: '800'
                    }}>
                      ${Number(currentSize?.price || 0).toFixed(2)}
                    </span>
                    <span style={{ fontSize: '0.85rem', color: '#64748b', transform: isSizeDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}>
                      ▾
                    </span>
                  </div>
                </button>

                {isSizeDropdownOpen && (
                  <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    backgroundColor: '#ffffff',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '14px',
                    boxShadow: '0 14px 32px rgba(15, 23, 42, 0.14)',
                    padding: '6px',
                    zIndex: 50,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}>
                    {product.customOptions.sizeOptions.map((sz, idx) => {
                      const isSelected = currentSize?.name === sz.name;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedSize(sz);
                            setIsSizeDropdownOpen(false);
                          }}
                          style={{
                            width: '100%',
                            padding: '11px 14px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: isSelected ? '#f0fdf4' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            cursor: 'pointer',
                            textAlign: 'left'
                          }}
                        >
                          <span style={{ fontSize: '0.92rem', fontWeight: isSelected ? '800' : '600', color: '#0f172a' }}>
                            {isSelected ? '✓ ' : ''}{sz.name}
                          </span>
                          <span style={{
                            padding: '3px 10px',
                            borderRadius: '999px',
                            backgroundColor: isSelected ? '#15803d' : '#f1f5f9',
                            color: isSelected ? '#ffffff' : '#0f172a',
                            fontSize: '0.84rem',
                            fontWeight: '800'
                          }}>
                            ${Number(sz.price || 0).toFixed(2)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {!(((product.category === 'Curtain' || product.category === 'Sheer Curtain') && !product.isReadyMade) || product.category === 'Valance') && !(product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole') && (
            <div style={{ marginBottom: '40px' }}>
              <label style={{ fontSize: '0.7rem', fontWeight: '800', display: 'block', marginBottom: '15px', letterSpacing: '1px', textTransform: 'uppercase' }}>
                {t('quantity') || 'Quantity'}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  backgroundColor: '#f9f9f9', 
                  borderRadius: '15px', 
                  padding: '5px' 
                }}>
                  <button 
                    type="button"
                    disabled={Number(product.stock) <= 0}
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    style={{ 
                      width: '40px', 
                      height: '40px', 
                      borderRadius: '12px', 
                      border: 'none', 
                      backgroundColor: '#fff', 
                      cursor: Number(product.stock) <= 0 ? 'not-allowed' : 'pointer',
                      fontSize: '1.2rem',
                      fontWeight: '700'
                    }}
                  >-</button>
                  <input 
                    type="number"
                    disabled={Number(product.stock) <= 0}
                    value={quantity}
                    onChange={(e) => {
                      const maxStock = Math.max(1, Number(product.stock) || 1);
                      setQuantity(Math.min(maxStock, Math.max(1, parseInt(e.target.value) || 1)));
                    }}
                    style={{ 
                      width: '60px', 
                      border: 'none', 
                      background: 'none', 
                      textAlign: 'center', 
                      fontWeight: '800',
                      fontSize: '1.1rem'
                    }}
                  />
                  <button 
                    type="button"
                    disabled={Number(product.stock) <= 0 || quantity >= Number(product.stock)}
                    onClick={() => setQuantity(Math.min(Math.max(1, Number(product.stock) || 1), quantity + 1))}
                    style={{ 
                      width: '40px', 
                      height: '40px', 
                      borderRadius: '12px', 
                      border: 'none', 
                      backgroundColor: '#fff', 
                      cursor: (Number(product.stock) <= 0 || quantity >= Number(product.stock)) ? 'not-allowed' : 'pointer',
                      fontSize: '1.2rem',
                      fontWeight: '700'
                    }}
                  >+</button>
                </div>
                <span style={{ fontSize: '0.8rem', color: '#666', fontWeight: '600' }}>{language === 'kh' ? 'គ្រឿង' : 'Units'}</span>
              </div>
            </div>
          )}


          {(product.category === 'Curtain' || product.category === 'Sheer Curtain') && !product.isReadyMade && (
            <div style={{ marginBottom: '36px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: '800', display: 'block', marginBottom: '12px', color: '#0f172a' }}>{t('pole_ring_color')}</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: '10px' }}>
                {combinedHardwareOptions.map(item => (
                  <button 
                    key={item.name}
                    type="button"
                    onClick={() => setSelectedPoleColor(item.name)}
                    style={{ 
                      width: '100%',
                      minWidth: 0,
                      padding: '12px 8px', 
                      borderRadius: '16px', 
                      border: selectedPoleColor === item.name ? '2.5px solid #0f172a' : '1.5px solid #e2e8f0', 
                      background: selectedPoleColor === item.name ? '#f8fafc' : '#ffffff', 
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'all 0.2s ease',
                      boxSizing: 'border-box'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                      {item.poleImageUrl && (
                        <img src={item.poleImageUrl} style={{ width: '54px', height: '54px', borderRadius: '10px', objectFit: 'contain', border: '1px solid #e2e8f0', backgroundColor: '#fff' }} alt="ដង" title="ដង (Pole)" />
                      )}
                      {item.imageUrl && (
                        <img src={item.imageUrl} style={{ width: '54px', height: '54px', borderRadius: '10px', objectFit: 'contain', border: '1px solid #e2e8f0', backgroundColor: '#fff' }} alt="កង" title="កង (Ring)" />
                      )}
                      {!item.imageUrl && !item.poleImageUrl && (
                        <div style={{ 
                          width: '54px', 
                          height: '54px', 
                          borderRadius: '50%', 
                          backgroundColor: item.color || '#eee',
                          border: '1px solid rgba(0,0,0,0.1)'
                        }}></div>
                      )}
                    </div>
                    <span style={{ fontSize: '0.78rem', fontWeight: selectedPoleColor === item.name ? '800' : '600', color: '#0f172a', textAlign: 'center', lineHeight: '1.3' }}>{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.category === 'Valance' && product.customOptions?.cascadeOptions?.length > 0 && (
            <div style={{ marginBottom: '30px' }}>
              <label style={{ fontSize: '0.7rem', fontWeight: '800', display: 'block', marginBottom: '15px' }}>{t('cascade_style')}</label>
              <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                {product.customOptions.cascadeOptions.map((cs, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setSelectedCascadeStyle(cs)}
                    style={{ 
                      flex: 1,
                      minWidth: '100px',
                      border: selectedCascadeStyle?.name === cs.name ? '2px solid black' : '1px solid #eee', 
                      padding: '10px', 
                      borderRadius: '12px', 
                      background: 'white', 
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <img src={cs.imageUrl} style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} />
                    <span style={{ fontSize: '0.65rem', fontWeight: selectedCascadeStyle?.name === cs.name ? '800' : '500' }}>{cs.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}


          <div style={{ display: 'flex', gap: '15px' }}>
            <button 
              type="button"
              disabled={Number(product.stock) <= 0}
              className="btn-add" 
              onClick={() => {
                if (Number(product.stock) <= 0) return;

                if (((product.category === 'Curtain' || product.category === 'Sheer Curtain') && !product.isReadyMade) || product.category === 'Valance' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole')) {
                  const isPole = product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole';
                  const itemsToAdd = windowSizes.map((w, idx) => {
                    const widthVal = parseFloat(w.width) || 0;
                    const heightVal = parseFloat(w.height) || 0;
                    const q = Math.max(1, parseInt(w.quantity) || 1);
                    const excessHeight = heightVal > 2.5 ? (heightVal - 2.5) : 0;
                    const heightMultiplier = 1 + excessHeight;
                    const itemCost = isPole
                      ? (Number(product.price) * widthVal * q).toFixed(2)
                      : (product.category === 'Curtain' || product.category === 'Valance')
                        ? (Number(product.price) * widthVal * heightMultiplier * q).toFixed(2)
                        : (Number(product.price) * widthVal * heightVal * q).toFixed(2);

                    const chosenImg = (() => {
                      if (!selectedColorName) return product.images?.[0];
                      const seen = new Set();
                      let modelNum = 0;
                      for (const img of (product.images || [])) {
                        const raw = (img.color || '').trim();
                        const label = raw || `ម៉ូដទី ${modelNum + 1}`;
                        if (!seen.has(label)) {
                          seen.add(label);
                          modelNum += 1;
                        }
                        if (label === selectedColorName) return img;
                      }
                      return null;
                    })();
                    return {
                      ...product,
                      imageUrl: chosenImg?.url || product.imageUrl || product.images?.[0]?.url,
                      windowLabel: w.label || `បង្អួចទី ${idx + 1}`,
                      selectedSize: isPole
                        ? { name: `${w.label || `បង្អួចទី ${idx + 1}`}: ${widthVal}m × ${q} គ្រឿង` }
                        : { name: `${w.label || `បង្អួចទី ${idx + 1}`}: ${widthVal}m × ${heightVal}m × ${q} គ្រឿង` },
                      selectedColorName,
                      customWidth: widthVal,
                      customHeight: isPole ? null : heightVal,
                      quantity: q,
                      poleColor: product.category === 'Curtain' ? (combinedHardwareOptions.find(rc => rc.name === selectedPoleColor) || { name: selectedPoleColor }) : null,
                      cascadeStyle: product.category === 'Valance' ? selectedCascadeStyle : null,
                      totalPrice: itemCost
                    };
                  });
                  onAddToCart(itemsToAdd);
                } else {
                  const chosenImg = (() => {
                    if (!selectedColorName) return product.images?.[0];
                    const seen = new Set();
                    let modelNum = 0;
                    for (const img of (product.images || [])) {
                      const raw = (img.color || '').trim();
                      const label = raw || `ម៉ូដទី ${modelNum + 1}`;
                      if (!seen.has(label)) {
                        seen.add(label);
                        modelNum += 1;
                      }
                      if (label === selectedColorName) return img;
                    }
                    return null;
                  })();
                  onAddToCart({
                    ...product,
                    imageUrl: chosenImg?.url || product.imageUrl || product.images?.[0]?.url,
                    selectedSize: (product.category === 'Fabric' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'tassel'))
                      ? { name: `${fabricMeters}m × ${quantity} គ្រឿង` }
                      : (selectedSize
                          ? { name: `${selectedSize.name} × ${quantity} គ្រឿង` }
                          : (product.fixedDimensions
                              ? { name: `${product.fixedDimensions} × ${quantity} គ្រឿង` }
                              : { name: `${quantity} គ្រឿង` })),
                    fixedDimensions: product.fixedDimensions || '',
                    selectedColorName,
                    fabricMeters: (product.category === 'Fabric' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'tassel')) ? (parseFloat(fabricMeters) || 0) : null,
                    quantity: quantity,
                    totalPrice
                  });
                }
              }}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                padding: '20px',
                borderRadius: 'var(--radius)',
                opacity: Number(product.stock) <= 0 ? 0.5 : 1,
                cursor: Number(product.stock) <= 0 ? 'not-allowed' : 'pointer'
              }}
            >
              <ShoppingBag size={20} />
              {Number(product.stock) <= 0 
                ? 'អស់ពីស្តុក (Out of Stock)' 
                : (((product.category === 'Curtain' || product.category === 'Sheer Curtain') && !product.isReadyMade) || product.category === 'Valance' || (product.category === 'Accessories' && product.subCategory?.toLowerCase() === 'pole'))
                  ? (windowSizes.length > 1 
                      ? (language === 'kh' ? `ដាក់ចូលកន្ត្រកទាំងអស់ (${windowSizes.length} បង្អួច) — $${totalWindowsSubtotal.toFixed(2)}` : `Add All to Cart (${windowSizes.length} Windows) — $${totalWindowsSubtotal.toFixed(2)}`)
                      : (language === 'kh' ? `ដាក់ចូលកន្ត្រក — $${totalWindowsSubtotal.toFixed(2)}` : `Add to Cart — $${totalWindowsSubtotal.toFixed(2)}`))
                  : t('add_to_cart')
              }
            </button>
          </div>
          
          <Link 
            to="/cart"
            className="btn-proceed"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              gap: '12px', 
              padding: '20px',
              marginTop: '15px',
              backgroundColor: '#fff',
              border: '1px solid #000',
              color: '#000',
              textDecoration: 'none',
              borderRadius: 'var(--radius)',
              fontWeight: '700',
              fontSize: '0.9rem',
              transition: 'all 0.3s ease',
              width: '100%',
              boxSizing: 'border-box'
            }}
          >
            {t('proceed_to_cart')}
            <ArrowRight size={20} />
          </Link>
          
          <div style={{ marginTop: '40px', fontSize: '0.7rem', color: '#999', display: 'grid', gap: '10px' }}>
            {product.category !== 'Fabric' && <p>• {t('hand_finished')}</p>}
            <p>• {t('premium_light')}</p>
            {product.category !== 'Fabric' && <p>• {t('custom_sizing')}</p>}
          </div>
        </div>
      </div>

      <BookMeasurementModal
        isOpen={isMeasurementOpen}
        onClose={() => setIsMeasurementOpen(false)}
      />
    </div>
  );
};

export default ProductDetail;
