import React, { useEffect } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

const BarcodeScanner = ({ onResult }) => {
  useEffect(() => {
    const html5QrCode = new Html5Qrcode("reader");
    
    const config = { fps: 10, qrbox: { width: 250, height: 150 } };

    html5QrCode.start(
      { facingMode: "environment" }, 
      config, 
      (decodedText) => {
        onResult(decodedText);
      },
      undefined
    ).catch((err) => {
      console.error("Error al iniciar el escáner:", err);
    });

    return () => {
      if (html5QrCode.isScanning) {
        html5QrCode.stop().catch(err => console.error("Error al detener el escáner:", err));
      }
    };
  }, [onResult]);

  return <div id="reader" style={{ width: '100%' }}></div>;
};

export default BarcodeScanner;
