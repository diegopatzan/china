import React, { useState, useRef, useEffect, useCallback } from 'react';
import './App.css';
import BarcodeScanner from './BarcodeScanner';
import { getProductByBarcode } from './odooService';

function App() {
  const [barcode, setBarcode] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const lastScannedRef = useRef(null);

  // Auto-focus input on mount
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const fetchProduct = useCallback(async (code) => {
    setLoading(true);
    setError(null);
    try {
      const results = await getProductByBarcode(code);
      setProducts(results);
      if (results.length === 0) {
        setError('Producto no encontrado');
      }
    } catch (err) {
      setError(err.message || 'Error al obtener el producto');
    } finally {
      setLoading(false);
      // Focus and select input for next scan
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, []);

  const handleBarcodeResult = useCallback((decodedText) => {
    if (decodedText === lastScannedRef.current) return;
    lastScannedRef.current = decodedText;
    setBarcode(decodedText);
    fetchProduct(decodedText);
  }, [fetchProduct]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (barcode) {
      fetchProduct(barcode);
    }
  };

  return (
    <div className="App bg-light min-vh-100">
      <div className="container py-5">
        <header className="text-center mb-5">
          <h1 className="display-4 fw-bold text-primary mb-3">Consultor de Precios Odoo</h1>
          <p className="text-muted">Escanea un código de barras o ingrésalo manualmente</p>
        </header>

        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">

            {/* Scanner Section */}
            <div className="card shadow-sm mb-4 border-0 overflow-hidden">
              <div className="card-body p-0 bg-dark">
                <BarcodeScanner onResult={handleBarcodeResult} />
              </div>
            </div>

            {/* Manual Search Section */}
            <form onSubmit={handleManualSubmit} className="input-group mb-4 shadow-sm">
              <input
                ref={inputRef}
                type="text"
                className="form-control form-control-lg"
                value={barcode}
                autoFocus
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Número de código de barras..."
              />
              <button className="btn btn-primary px-4" type="submit">
                Buscar
              </button>
            </form>

            {/* Status Messages */}
            {loading && (
              <div className="text-center my-3">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Cargando...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="alert alert-danger shadow-sm" role="alert">
                {error}
              </div>
            )}

            {/* Product List */}
            <div className="product-list">
              {products.map((product) => (
                <div key={product.id} className="card shadow-sm border-0 mb-3 overflow-hidden animate-fade-in">
                  <div className="row g-0">
                    <div className="col-12 p-4">
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <h5 className="card-title fw-bold mb-0 text-dark">{product.display_name}</h5>
                        <span className="badge bg-success-subtle text-success fs-6">
                          {product.list_price.toFixed(2)} {Array.isArray(product.currency_id) ? product.currency_id[1] : ''}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center">
                        <small className="text-muted">Código: {product.barcode}</small>
                        {product.qty_available !== undefined && (
                          <span className={`badge ${product.qty_available > 0 ? 'bg-info-subtle text-info' : 'bg-danger-subtle text-danger'}`}>
                            Stock: {product.qty_available}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
