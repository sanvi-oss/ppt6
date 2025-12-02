import React, { useState, useEffect } from 'react';

const IPFSStatus = () => {
  const [lastHash, setLastHash] = useState('');
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    const hash = localStorage.getItem('lastIPFSHash');
    if (hash) {
      setLastHash(hash);
      setStatus('saved');
    }
  }, []);

  const copyToClipboard = () => {
    if (lastHash) {
      navigator.clipboard.writeText(lastHash);
      setStatus('copied');
      setTimeout(() => setStatus('saved'), 2000);
    }
  };

  if (!lastHash) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg p-3 shadow-lg max-w-xs">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        <span className="text-sm font-medium">IPFS Saved</span>
      </div>
      <div className="text-xs text-neutral-600 dark:text-neutral-400 mb-2">
        Hash: {lastHash.substring(0, 12)}...
      </div>
      <button
        onClick={copyToClipboard}
        className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 transition-colors"
      >
        {status === 'copied' ? 'Copied!' : 'Copy Hash'}
      </button>
    </div>
  );
};

export default IPFSStatus;