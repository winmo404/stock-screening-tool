export const formatCurrency = (value: number): string => {
    return `$${value.toFixed(2)}`;
};

export const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US');
};

export const calculatePercentageChange = (current: number, previous: number): number => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
};