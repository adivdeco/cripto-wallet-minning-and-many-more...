import React, { useEffect, useState, useCallback } from 'react';
import { useWallet } from '../context/WalletContext';
import { getEthBalance, getSolBalance, getBtcBalance } from '../services/blockchain';
import { Eye, EyeOff, LogOut, RefreshCcw, Shield, Copy, Send, ExternalLink } from 'lucide-react';
import CoinDetails from '../components/AssetCard';

function WalletDashboard() {
    const { wallet, logout } = useWallet();
    const [balances, setBalances] = useState({ eth: null, sol: null, btc: null });
    const [showMnemonic, setShowMnemonic] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [selectedCoin, setSelectedCoin] = useState('ETH');

    const fetchBalances = useCallback(async () => {
        if (!wallet || !wallet.ethereum || !wallet.bitcoin || !wallet.solana) return;

        try {
            setIsRefreshing(true);
            const [eth, sol, btc] = await Promise.all([
                getEthBalance(wallet.ethereum.address),
                getSolBalance(wallet.solana.address),
                getBtcBalance(wallet.bitcoin.address)
            ]);
            setBalances({ eth, sol, btc });
        } catch (error) {
            console.error("Failed to fetch all balances:", error);
        } finally {
            setIsRefreshing(false);
        }
    }, [wallet]);

    useEffect(() => {
        fetchBalances();
        const interval = setInterval(fetchBalances, 30000);
        return () => clearInterval(interval);
    }, [fetchBalances]);

    const coins = [
        { name: 'Ethereum', symbol: 'ETH', ...wallet.ethereum },
        { name: 'Solana', symbol: 'SOL', ...wallet.solana },
        { name: 'Bitcoin', symbol: 'BTC', ...wallet.bitcoin },
    ];

    const currentCoin = coins.find(c => c.symbol === selectedCoin) || coins[0];

    if (!wallet || !wallet.ethereum || !wallet.bitcoin || !wallet.solana) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 p-4">
                <div className="bg-gray-800/80 backdrop-blur-lg rounded-2xl shadow-xl p-8 border border-red-500/30 max-w-md w-full">
                    <h2 className="text-2xl font-bold text-red-400 mb-4 flex items-center">
                        <Shield className="mr-2" /> Wallet Data Error
                    </h2>
                    <p className="text-gray-300 mb-6">
                        There was a problem loading your wallet data. Please try logging out and importing your wallet again.
                    </p>
                    <button
                        onClick={logout}
                        className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium py-3 px-4 rounded-lg transition-all duration-300 flex items-center justify-center"
                    >
                        <LogOut className="mr-2" /> Logout
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 flex flex-col bg-gradient-to-br from-gray-950 to-purple-900 overflow-y-auto">
            {/* Header */}
            <header className="flex justify-between items-center p-6 border-b border-gray-800">
                <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-400">
                    Accord Wallet
                </h1>
                <div className="flex gap-3">
                    {/* <button
                        onClick={fetchBalances}
                        disabled={isRefreshing}
                        className="bg-gray-800 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-all"
                    >
                        <RefreshCcw className={`${isRefreshing ? 'animate-spin' : ''}`} />
                        {isRefreshing ? 'Refreshing...' : 'Refresh'}
                    </button> */}
                    <button
                        onClick={logout}
                        className="bg-gray-800/60 text-white/80 font-bold py-2 px-5 rounded-lg border border-gray-700 hover:border-red-500/80 hover:bg-gray-700/80 hover:shadow-[0_0_15px_-5px_rgba(239,68,68,0.5)] transition-all duration-300 flex items-center gap-2"
                    >
                        <LogOut className='text-red-400' /> Logout
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex flex-1 overflow-hidden">
                {/* Left Panel - Coin List */}
                <div className="w-80 border-r border-gray-800 overflow-y-auto">
                    <div className="p-6">
                        <h2 className="text-lg font-semibold text-gray-300 mb-4">Your Assets</h2>
                        <div className="space-y-3">
                            {coins.map(coin => (
                                <button
                                    key={coin.symbol}
                                    onClick={() => setSelectedCoin(coin.symbol)}
                                    className={`w-full flex items-center justify-between p-4 rounded-xl transition-all ${selectedCoin === coin.symbol ? 'bg-gray-800/50 border border-cyan-500/20' : 'bg-gray-800/30 hover:bg-gray-800/50'}`}
                                >
                                    <div className="flex items-center">
                                        <img
                                            src={`https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.symbol === 'BTC' ? '1' : coin.symbol === 'ETH' ? '1027' : '5426'}.png`}
                                            alt={coin.symbol}
                                            className="w-8 h-8 mr-3"
                                        />
                                        <div className="text-left">
                                            <h3 className="font-medium text-white">{coin.name}</h3>
                                            <p className="text-xs text-gray-400">{coin.symbol}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-medium text-white">
                                            {balances[coin.symbol.toLowerCase()] !== null ?
                                                parseFloat(balances[coin.symbol.toLowerCase()]).toFixed(6) : '...'}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            ≈ ${balances[coin.symbol.toLowerCase()] !== null ?
                                                (balances[coin.symbol.toLowerCase()] * 1800).toFixed(2) : '...'}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Mnemonic Phrase */}
                    <div className="p-6 border-t border-gray-800">
                        <div className="relative bg-gray-800/80 backdrop-blur-sm border border-yellow-500/30 rounded-xl p-4 transition-all duration-300">
                            <div className="flex justify-between items-center mb-3">
                                <h3 className="font-bold text-yellow-400 flex items-center text-sm">
                                    <Shield className="mr-2" size={16} /> Recovery Phrase
                                </h3>
                                <button
                                    onClick={() => setShowMnemonic(!showMnemonic)}
                                    className="text-yellow-400 hover:text-yellow-300 transition-colors p-1 rounded-full"
                                >
                                    {showMnemonic ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            <div className={`font-mono text-xs break-words transition-all duration-300 ${showMnemonic ? 'text-yellow-300' : 'text-transparent blur-md'}`}>
                                {wallet.mnemonic}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Panel - Coin Details */}
                <div className="flex-1 overflow-y-auto p-6">
                    <CoinDetails
                        coin={currentCoin}
                        balance={balances[currentCoin.symbol.toLowerCase()]}
                        onTransactionSuccess={fetchBalances}
                    />

                </div>
            </div>
        </div>
    );
}



export default WalletDashboard;