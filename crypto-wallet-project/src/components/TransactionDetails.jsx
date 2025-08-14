import React, { useState, useEffect } from 'react';
import { ExternalLink, Copy, CheckCircle, XCircle } from 'lucide-react';
import { getSolTransaction, getEthTransaction, getBtcTransactions } from '../services/blockchain';
import { ethers } from 'ethers';

const TransactionDetails = ({ coin, transactionHash, onClose }) => {
    const [transaction, setTransaction] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchTransaction = async () => {
            if (!transactionHash) return;
            try {
                setLoading(true);
                let txData;
                switch (coin.symbol) {
                    case 'ETH':
                        // Note: Etherscan API for a single transaction hash is a premium feature.
                        // We will fetch the list and find the transaction.
                        const ethTxs = await getEthTransaction(coin.address);
                        txData = ethTxs.find(tx => tx.hash === transactionHash);
                        break;
                    case 'BTC':
                        // Note: Blockchain.info API for a single transaction hash can be fetched like this
                        const btcRes = await fetch(`https://blockchain.info/rawtx/${transactionHash}?cors=true`);
                        txData = await btcRes.json();
                        break;
                    case 'SOL':
                        // The getSolTransaction function in the service gets a list.
                        // For a single transaction, a more direct RPC call is better.
                        const solTxs = await getSolTransaction(coin.address);
                        txData = solTxs.find(tx => tx.hash === transactionHash);
                        break;
                    default:
                        throw new Error('Unsupported coin type');
                }
                setTransaction(txData);
                setError(null);
            } catch (err) {
                setError('Failed to fetch transaction details');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchTransaction();
    }, [transactionHash, coin]);

    const getExplorerUrl = () => {
        switch (coin.symbol) {
            case 'ETH': return `https://etherscan.io/tx/${transactionHash}`;
            case 'BTC': return `https://www.blockchain.com/btc/tx/${transactionHash}`;
            case 'SOL': return `https://solscan.io/tx/${transactionHash}`;
            default: return '#';
        }
    };

    const renderEthDetails = () => (
        <div className="space-y-4">
            <div className="bg-gray-800/50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-400">From</span>
                    <span className="text-white font-mono text-sm truncate">{transaction.from}</span>
                </div>
                <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-400">To</span>
                    <span className="text-white font-mono text-sm truncate">{transaction.to}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-gray-400">Value</span>
                    <span className="text-white">{transaction.value} ETH</span>
                </div>
            </div>
        </div>
    );

    const renderBtcDetails = () => (
        <div className="space-y-4">
            <div className="bg-gray-800/50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-400">Fee</span>
                    <span className="text-white">{transaction.fee / 100000000} BTC</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-gray-400">Received Time</span>
                    <span className="text-white">{new Date(transaction.time * 1000).toLocaleString()}</span>
                </div>
            </div>
        </div>
    );

    const renderSolDetails = () => (
        <div className="space-y-4">
            <div className="bg-gray-800/50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-400">Status</span>
                    <span className={`capitalize ${transaction.status === 'success' ? 'text-green-400' : 'text-red-400'}`}>{transaction.status}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-gray-400">Amount</span>
                    <span className="text-white">{transaction.value.toFixed(9)} SOL</span>
                </div>
            </div>
        </div>
    );

    const renderTransactionDetails = () => {
        switch (coin.symbol) {
            case 'ETH':
                return renderEthDetails();
            case 'BTC':
                return renderBtcDetails();
            case 'SOL':
                return renderSolDetails();
            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold text-white">
                            {coin.name} Transaction Details
                        </h3>
                        <button onClick={onClose} className="text-gray-400 hover:text-white">
                            &times;
                        </button>
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-500"></div>
                        </div>
                    ) : error ? (
                        <div className="bg-red-900/30 text-red-400 p-4 rounded-lg">
                            {error}
                        </div>
                    ) : transaction ? (
                        <>
                            {renderTransactionDetails()}
                            <div className="bg-gray-800/50 p-4 rounded-lg mt-4">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-gray-400">Transaction ID</span>
                                    <button
                                        onClick={() => navigator.clipboard.writeText(transactionHash)}
                                        className="text-cyan-400 hover:text-cyan-300 flex items-center"
                                    >
                                        <Copy size={14} className="mr-1" />
                                    </button>
                                </div>
                                <div className="flex items-center justify-between">
                                    <p className="font-mono text-sm break-all">
                                        {transactionHash}
                                    </p>
                                    <a
                                        href={getExplorerUrl()}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-cyan-400 hover:text-cyan-300 ml-2 flex items-center"
                                    >
                                        <ExternalLink size={14} />
                                    </a>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-8 text-gray-400">
                            No transaction data available
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TransactionDetails;