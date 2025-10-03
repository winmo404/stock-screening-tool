import React from 'react';
import { createRoot } from 'react-dom/client';
import StockScreener from './components/StockScreener';
import './styles/main.css';

const App: React.FC = () => {
    return (
        <div className="app">
            <header className="app-header">
                <h1>Stock Screening Tool</h1>
                <p>Real-time stock data and advanced screening</p>
            </header>
            <main className="app-main">
                <StockScreener />
            </main>
        </div>
    );
};

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(<App />);
} else {
    console.error('Root container not found');
}