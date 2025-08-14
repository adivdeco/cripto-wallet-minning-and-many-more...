import { ethers } from 'ethers';
import { Connection, Keypair, Transaction, SystemProgram, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import * as bitcoin from 'bitcoinjs-lib';
import * as ecc from 'tiny-secp256k1'
import { ECPairFactory } from 'ecpair';
const ECPair = ECPairFactory(ecc);
import axios from 'axios';

// --- RPC URLs & API Keys ---
// It's highly recommended to use environment variables for these keys in production
const ETH_RPC_URL = 'https://go.getblock.us/b3bcce55c3ab45dc824809ea1392f125';
export const SOL_RPC_URL = 'https://go.getblock.us/b3a7743666e34466863bff4aff3a55bd';
const ETHERSCAN_API_KEY = 'YOUR_ETHERSCAN_API_KEY'; // Replace with your Etherscan API Key

// --- Balance Fetching ---
export async function getEthBalance(address) {
    const provider = new ethers.JsonRpcProvider(ETH_RPC_URL);
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
}
export async function getSolBalance(address) {
    const connection = new Connection(SOL_RPC_URL);
    const publicKey = new PublicKey(address);
    const balance = await connection.getBalance(publicKey);
    return balance / LAMPORTS_PER_SOL;
}

export async function getBtcBalance(address) {
    try {
        const response = await fetch(`https://blockchain.info/q/addressbalance/${address}`);
        if (!response.ok) throw new Error(`BTC balance fetch failed for address: ${address}`);
        const data = await response.text();
        return parseInt(data) / 100000000; // Satoshis to BTC
    } catch (error) {
        console.error("Failed to fetch BTC balance:", error);
        return 0;
    }
}

// --- Transaction History ---

export const getEthTransaction = async (address) => {
    try {
        const response = await axios.get(`https://api.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&sort=desc&apikey=${ETHERSCAN_API_KEY}`);

        // Safety Check: Etherscan returns a string message on failure, so we must check if the result is an array.
        if (response.data.status === "1" && Array.isArray(response.data.result)) {
            return response.data.result.map(tx => ({
                hash: tx.hash,
                from: tx.from,
                to: tx.to,
                value: ethers.formatEther(tx.value),
                timestamp: parseInt(tx.timeStamp) * 1000,
                status: tx.isError === "0" ? "success" : "failed",
            }));
        } else {
            console.warn("Etherscan API did not return a valid transaction list. Message:", response.data.message);
            return [];
        }
    } catch (error) {
        console.error("Error fetching ETH transactions:", error);
        return [];
    }
};


export const getBtcTransactions = async (address) => {
    try {
        const response = await axios.get(`https://blockchain.info/rawaddr/${address}?limit=10`);
        // Ensure txs exist before mapping
        if (response.data && Array.isArray(response.data.txs)) {
            return response.data.txs.map(tx => ({
                hash: tx.hash,
                value: tx.result / 100000000,
                timestamp: tx.time * 1000,
                status: "success", // BTC doesn't have failed status in this API
                fee: tx.fee / 100000000,
                symbol: "BTC"
            }));
        }
        return [];
    } catch (error) {
        console.error("Error fetching BTC transactions:", error);
        return [];
    }
};


export const getSolTransaction = async (address) => {
    try {
        const connection = new Connection(SOL_RPC_URL);
        const publicKey = new PublicKey(address);

        const signatures = await connection.getSignaturesForAddress(publicKey, { limit: 15 });

        if (!signatures || signatures.length === 0) {
            return [];
        }

        const transactions = await Promise.all(
            signatures.map(async (signatureInfo) => {
                try {
                    const tx = await connection.getTransaction(signatureInfo.signature, {
                        maxSupportedTransactionVersion: 0,
                    });

                    if (!tx || !tx.meta) {
                        console.warn(`Could not fetch details for SOL tx: ${signatureInfo.signature}`);
                        return null;
                    }

                    // **THE FIX IS HERE:** Using `accountKeys` for broader compatibility
                    const accountIndex = tx.transaction.message.accountKeys.findIndex(
                        (key) => key.toBase58() === address
                    );

                    let value = 0;
                    if (accountIndex !== -1) {
                        const preBalance = tx.meta.preBalances[accountIndex];
                        const postBalance = tx.meta.postBalances[accountIndex];
                        if (typeof preBalance === 'number' && typeof postBalance === 'number') {
                            value = (postBalance - preBalance) / LAMPORTS_PER_SOL;
                        }
                    }

                    return {
                        hash: signatureInfo.signature,
                        timestamp: signatureInfo.blockTime ? signatureInfo.blockTime * 1000 : Date.now(),
                        status: tx.meta.err ? "failed" : "success",
                        value: value,
                        symbol: "SOL"
                    };

                } catch (err) {
                    console.error(`Failed to process SOL transaction ${signatureInfo.signature}:`, err);
                    return null;
                }
            })
        );

        return transactions.filter(tx => tx !== null);

    } catch (error) {
        console.error("Error fetching SOL transactions:", error);
        return [];
    }
};

// --- Transaction Sending ---
// (Your sending functions below are correct and do not need changes)
export async function sendEth(privateKey, to, amountStr) {
    //... implementation
}

export async function sendSol(privateKey, to, amount) {
    //... implementation
}

export async function sendBtc(privateKeyWIF, toAddress, amountBTC) {
    //... implementation
}