import { ethers } from 'ethers';
import { Connection, Keypair, Transaction, SystemProgram, LAMPORTS_PER_SOL, PublicKey, sendAndConfirmTransaction } from '@solana/web3.js';
import bs58 from 'bs58';
import * as bitcoin from 'bitcoinjs-lib';
import * as ecc from 'tiny-secp256k1'
import { ECPairFactory } from 'ecpair';
const ECPair = ECPairFactory(ecc);
import axios from 'axios';

// --- RPC URLs ---
const ETH_RPC_URL = 'https://go.getblock.us/b3bcce55c3ab45dc824809ea1392f125';
export const SOL_RPC_URL = 'https://go.getblock.us/b3a7743666e34466863bff4aff3a55bd';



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

// transaction History
// Add these new functions to your blockchain service


export const getEthTransaction = async (address) => {
  try {
    const response = await axios.get(`https://api.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&sort=desc&apikey=Z429AVYAEKJXQEDB2KT45JX6YJUZ9QMTPD`);
    return response?.data?.result?.map(tx => ({
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      value: ethers.formatEther(tx.value),
      timestamp: parseInt(tx.timeStamp) * 1000,
      status: tx.isError === "0" ? "success" : "failed",
    }));
  } catch (error) {
    console.error("Error fetching ETH transactions:", error);
    return [];
  }
};


export const getBtcTransactions = async (address) => {
  try {
    const response = await axios.get(`https://blockchain.info/rawaddr/${address}?limit=10`);
    return response.data.txs.map(tx => ({
      hash: tx.hash,
      value: tx.result / 100000000,
      timestamp: tx.time * 1000,
      status: "success", // BTC doesn't have failed status in this API
      fee: tx.fee / 100000000,
      symbol: "BTC"
    }));
  } catch (error) {
    console.error("Error fetching BTC transactions:", error);
    return [];
  }
};





// export const getSolTransaction = async (address) => {
//   try {
//     const connection = new Connection(SOL_RPC_URL);
//     const publicKey = new PublicKey(address);

//     // 1. Get the most recent transaction signatures
//     const signatures = await connection.getSignaturesForAddress(publicKey, { limit: 15 });
//     console.log("sign: ", signatures);

//     if (!signatures || signatures.length === 0) {
//       return []; // No transactions found, return early
//     }

//     // 2. Fetch details for each signature
//     const transactions = await Promise.all(
//       signatures.map(async (signatureInfo) => {
//         try {
//           // **CRITICAL FIX**: Specify the version to handle modern transactions.
//           const tx = await connection.getTransaction(signatureInfo.signature, {
//             maxSupportedTransactionVersion: 0,
//           });
//           console.log(tx);


//           // Gracefully handle if a transaction detail can't be fetched
//           if (!tx || !tx.meta) {
//             console.warn(`Could not fetch details for SOL tx: ${signatureInfo.signature}`);
//             return null; // Will be filtered out later
//           }

//           // Find the index of the wallet's address to calculate balance change
//           const accountIndex = tx.transaction.message.staticAccountKeys.findIndex(
//             (key) => key.toBase58() === address
//           );

//           let value = 0;
//           // Calculate the net SOL change for the wallet address
//           if (accountIndex !== -1) {
//             const preBalance = tx.meta.preBalances[accountIndex];
//             const postBalance = tx.meta.postBalances[accountIndex];
//             if (typeof preBalance === 'number' && typeof postBalance === 'number') {
//               value = (postBalance - preBalance) / LAMPORTS_PER_SOL;
//             }
//           }

//           return {
//             hash: signatureInfo.signature,
//             timestamp: signatureInfo.blockTime ? signatureInfo.blockTime * 1000 : Date.now(),
//             status: tx.meta.err ? "failed" : "success",
//             value: value, // The calculated positive or negative value
//             symbol: "SOL"
//           };

//         } catch (err) {
//           // Log an error for a single failed transaction but don't crash the whole process
//           console.error(`Failed to process SOL transaction ${signatureInfo.signature}:`, err);
//           return null;
//         }
//       })
//     );

//     // 3. Filter out any transactions that failed to process (returned as null)
//     return transactions.filter(tx => tx !== null);

//   } catch (error) {
//     console.error("Error fetching SOL transactions:", error);
//     return []; // Return empty array on catastrophic failure
//   }
// };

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

export async function sendEth(privateKey, to, amountStr) {
  const provider = new ethers.JsonRpcProvider(ETH_RPC_URL);
  const wallet = new ethers.Wallet(privateKey, provider);
  const tx = await wallet.sendTransaction({ to, value: ethers.parseEther(amountStr) });
  await tx.wait();
  return tx.hash;
}

export async function sendSol(privateKey, to, amount) {
  const connection = new Connection(SOL_RPC_URL, 'confirmed');
  const fromKeypair = Keypair.fromSecretKey(bs58.decode(privateKey));
  const toPublicKey = new PublicKey(to);
  const { blockhash } = await connection.getLatestBlockhash();

  const transaction = new Transaction({
    feePayer: fromKeypair.publicKey,
    recentBlockhash: blockhash,
  }).add(
    SystemProgram.transfer({
      fromPubkey: fromKeypair.publicKey,
      toPubkey: toPublicKey,
      lamports: amount * LAMPORTS_PER_SOL,
    })
  );

  transaction.sign(fromKeypair);
  const signature = await connection.sendRawTransaction(transaction.serialize());
  return signature;
}

export async function sendBtc(privateKeyWIF, toAddress, amountBTC) {
  const network = bitcoin.networks.bitcoin;
  const keyPair = ECPair.fromWIF(privateKeyWIF, network);
  const { address: fromAddress } = bitcoin.payments.p2pkh({ pubkey: keyPair.publicKey, network });

  const utxoResponse = await fetch(`https://blockchain.info/unspent?active=${fromAddress}`);
  const utxoData = await utxoResponse.json();
  const utxos = utxoData.unspent_outputs;
  if (utxos.length === 0) throw new Error("No spendable outputs (UTXOs) found.");

  const psbt = new bitcoin.Psbt({ network });
  const amountSatoshis = Math.floor(amountBTC * 1e8);
  const fee = 15000; // Simplified fee
  let totalInput = 0;

  for (const utxo of utxos) {
    if (totalInput >= amountSatoshis + fee) break;
    totalInput += utxo.value;
    const txHex = await (await fetch(`https://blockchain.info/rawtx/${utxo.tx_hash_big_endian}?format=hex`)).text();
    psbt.addInput({ hash: utxo.tx_hash_big_endian, index: utxo.tx_output_n, nonWitnessUtxo: Buffer.from(txHex, 'hex') });
  }

  if (totalInput < amountSatoshis + fee) throw new Error("Insufficient funds for transaction.");

  psbt.addOutput({ address: toAddress, value: amountSatoshis });
  const change = totalInput - amountSatoshis - fee;
  if (change > 546) psbt.addOutput({ address: fromAddress, value: change }); // Don't create dust outputs

  psbt.signAllInputs(keyPair);
  psbt.finalizeAllInputs();

  const txHex = psbt.extractTransaction().toHex();
  const broadcastResponse = await fetch('https://blockchain.info/pushtx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `tx=${txHex}`
  });

  if (!broadcastResponse.ok) {
    const text = await broadcastResponse.text();
    throw new Error(`Failed to broadcast BTC transaction: ${text}`);
  }
  return psbt.extractTransaction().getId();
}