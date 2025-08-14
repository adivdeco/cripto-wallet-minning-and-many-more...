import React, { useEffect, useState, } from 'react';
import { Copy, Send, ExternalLink } from 'lucide-react';
import TransactionDetails from '../components/TransactionDetails';
import * as blockchain from '../services/blockchain';

function CoinDetails({ coin, balance, onTransactionSuccess }) {
    const [recipient, setRecipient] = useState('');
    const [amount, setAmount] = useState('');
    const [sending, setSending] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('send');
    const [transactionHistory, setTransactionHistory] = useState([]);
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [showTransactionDetails, setShowTransactionDetails] = useState(false);
    const [loadingTransactions, setLoadingTransactions] = useState(false);

    const gradientColors = {
        ETH: 'from-cyan-400 to-blue-500',
        SOL: 'from-purple-400 to-pink-500',
        BTC: 'from-yellow-400 to-orange-500'
    };

    const fetchTransactionHistory = async () => {
        if (!coin.address) return;
        setLoadingTransactions(true);
        try {
            let transactions = [];
            switch (coin.symbol) {
                case 'ETH':
                    transactions = await blockchain.getEthTransaction(coin.address);
                    break;
                case 'BTC':
                    transactions = await blockchain.getBtcTransactions(coin.address);
                    break;
                case 'SOL':
                    transactions = await blockchain.getSolTransaction(coin.address);
                    break;
                default:
                    break;
            }
            setTransactionHistory(Array.isArray(transactions) ? transactions : []);
        } catch (error) {
            console.error("Error fetching transactions:", error);
            setTransactionHistory([]);
        } finally {
            setLoadingTransactions(false);
        }
    };

    useEffect(() => {
        fetchTransactionHistory();
    }, [coin]);

    const handleSend = async (e) => {
        e.preventDefault();
        setSending(true);
        setMessage('');
        setError('');
        try {
            if (coin.symbol === 'ETH' || coin.symbol === 'BTC') {
                const txHash = coin.symbol === 'ETH'
                    ? await blockchain.sendEth(coin.privateKey, recipient, amount)
                    : await blockchain.sendBtc(coin.privateKey, recipient, parseFloat(amount));

                setMessage(<>
                    Transaction successful!
                    <a href={coin.symbol === 'ETH'
                        ? `https://etherscan.io/tx/${txHash}`
                        : `https://blockstream.info/tx/${txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 inline-flex items-center text-blue-400 hover:text-blue-300"
                    >
                        View <ExternalLink className="ml-1" size={14} />
                    </a>
                </>);
                onTransactionSuccess();
                setRecipient('');
                setAmount('');
            } else if (coin.symbol === 'SOL') {
                const signature = await blockchain.sendSol(coin.privateKey, recipient, parseFloat(amount));
                setMessage(`Transaction sent! Confirming...`);
                // Implement polling for Solana confirmation if needed
            }
        } catch (err) {
            setError(`Error: ${err.message}`);
        } finally {
            setSending(false);
        }
    };


    return (
        <div className="max-w-2xl mx-auto">
            {/* Coin Header */}
            <div className="flex items-center mb-6">
                <img
                    src={`https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.symbol === 'BTC' ? '1' : coin.symbol === 'ETH' ? '1027' : '5426'}.png`}
                    alt={coin.symbol}
                    className="w-12 h-12 mr-4"
                />
                <div>
                    <h2 className="text-2xl font-bold text-white">{coin.name} ({coin.symbol})</h2>
                    <p className="text-gray-400">Balance: {balance !== null ? parseFloat(balance).toFixed(6) : '...'} {coin.symbol}</p>
                </div>
            </div>

            {/* Address */}
            <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-400 text-sm">Your {coin.symbol} Address</span>
                    <button
                        onClick={() => {
                            navigator.clipboard.writeText(coin.address);
                            setMessage('Address copied!');
                            setTimeout(() => setMessage(''), 3000);
                        }}
                        className="text-gray-400 hover:text-white transition-colors flex items-center text-sm"
                    >
                        <Copy size={14} className="mr-1" /> Copy
                    </button>
                </div>
                <p className="font-mono text-sm break-all bg-gray-900/50 p-2 rounded">
                    {coin.address}
                </p>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-700 mb-6">
                <button
                    className={`py-3 px-6 font-medium ${activeTab === 'send' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'}`}
                    onClick={() => setActiveTab('send')}
                >
                    Send
                </button>
                <button
                    className={`py-3 px-6 font-medium ${activeTab === 'receive' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'}`}
                    onClick={() => setActiveTab('receive')}
                >
                    Receive
                </button>
            </div>

            {/* Send Form */}
            {activeTab === 'send' && (
                <form onSubmit={handleSend} className="bg-gray-800/50 rounded-xl p-6">
                    <div className="mb-4">
                        <label className="block text-gray-400 text-sm mb-2">Recipient Address</label>
                        <input
                            type="text"
                            placeholder={`Enter ${coin.symbol} address`}
                            value={recipient}
                            onChange={(e) => setRecipient(e.target.value)}
                            required
                            className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition"
                        />
                    </div>
                    <div className="mb-6">
                        <label className="block text-gray-400 text-sm mb-2">Amount</label>
                        <input
                            type="text"
                            placeholder="0.0"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            required
                            className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={sending || !recipient || !amount}
                        className={`w-full bg-gradient-to-r ${gradientColors[coin.symbol]} hover:opacity-90 text-white font-medium py-3 px-4 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${sending ? 'opacity-80' : ''}`}
                    >
                        {sending ? (
                            <span className="loading loading-spinner loading-sm"></span>
                        ) : (
                            <Send size={16} />
                        )}
                        Send {coin.symbol}
                    </button>
                </form>
            )}

            {/* Receive Section */}
            {activeTab === 'receive' && (
                <div className="bg-gray-800/50 rounded-xl p-6 text-center">
                    <div className="bg-gray-900/50 p-6 rounded-lg mb-4">
                        <p className="text-gray-300 text-sm mb-4">Your {coin.symbol} Address</p>
                        <p className="font-mono text-sm break-all mb-6">{coin.address}</p>
                        <button
                            onClick={() => {
                                navigator.clipboard.writeText(coin.address);
                                setMessage('Address copied!');
                                setTimeout(() => setMessage(''), 3000);
                            }}
                            className="bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-2 mx-auto"
                        >
                            <Copy size={14} /> Copy Address
                        </button>
                    </div>
                    <p className="text-gray-400 text-sm">
                        Share this address to receive {coin.symbol} payments
                    </p>
                </div>
            )}

            {/* Transaction History Section */}
            <div className="mt-8">
                <h4 className="text-lg font-semibold text-white mb-4">Recent Transactions</h4>
                {loadingTransactions ? (
                    <div className="flex justify-center py-4">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-500"></div>
                    </div>
                ) : transactionHistory.length > 0 ? (
                    <div className="space-y-2">
                        {transactionHistory.map((tx) => (
                            <div
                                key={tx.hash}
                                className="bg-gray-800/50 hover:bg-gray-800/70 p-3 rounded-lg cursor-pointer transition-colors"
                                onClick={() => {
                                    setSelectedTransaction(tx.hash);
                                    setShowTransactionDetails(true);
                                }}
                            >
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center">
                                        <div className={`w-2 h-2 rounded-full mr-2 ${tx.status === 'success' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                        <span className="text-sm font-mono truncate max-w-xs">
                                            {tx.hash.slice(0, 8)}...{tx.hash.slice(-8)}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-sm ${parseFloat(tx.value) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                            {parseFloat(tx.value) >= 0 ? '+' : ''}{parseFloat(tx.value).toFixed(6)} {coin.symbol}
                                        </span>
                                        <div className="text-xs text-gray-400">
                                            {new Date(tx.timestamp).toLocaleString()}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4 text-gray-400">
                        No transactions found
                    </div>
                )}
            </div>

            {/* Transaction Details Modal */}
            {showTransactionDetails && (
                <TransactionDetails
                    coin={coin}
                    transactionHash={selectedTransaction}
                    onClose={() => setShowTransactionDetails(false)}
                />
            )}


            {/* Messages */}
            {message && (
                <div className="mt-6 p-4 bg-green-900/30 text-green-400 text-sm rounded-lg border border-green-800/50">
                    {message}
                </div>
            )}
            {error && (
                <div className="mt-6 p-4 bg-red-900/30 text-red-400 text-sm rounded-lg border border-red-800/50">
                    {error}
                </div>
            )}
        </div>
    );
}

export default CoinDetails;



