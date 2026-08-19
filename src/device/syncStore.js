let pendingTransactions = [];

// add transaction
export const addPendingTransaction = (proof) => {
    pendingTransactions.push(proof);
};

// get all
export const getPendingTransactions = () => {
    return pendingTransactions;
};

// clear after sync
export const clearPendingTransactions = () => {
    pendingTransactions = [];
};