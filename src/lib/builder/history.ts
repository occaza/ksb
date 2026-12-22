export interface HistoryState<T> {
	past: T[];
	present: T;
	future: T[];
	maxEntries: number;
}

function cloneSnapshot<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

export function createHistory<T>(initial: T, maxEntries = 40): HistoryState<T> {
	return {
		past: [],
		present: cloneSnapshot(initial),
		future: [],
		maxEntries
	};
}

export function pushHistory<T>(state: HistoryState<T>, next: T): HistoryState<T> {
	const past = [...state.past, cloneSnapshot(state.present)];
	if (past.length > state.maxEntries) {
		past.shift();
	}
	return {
		...state,
		past,
		present: cloneSnapshot(next),
		future: []
	};
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
	if (state.past.length === 0) return state;
	const previous = state.past[state.past.length - 1];
	const nextPast = state.past.slice(0, -1);
	return {
		...state,
		past: nextPast,
		present: cloneSnapshot(previous),
		future: [cloneSnapshot(state.present), ...state.future]
	};
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
	if (state.future.length === 0) return state;
	const next = state.future[0];
	const nextFuture = state.future.slice(1);
	return {
		...state,
		past: [...state.past, cloneSnapshot(state.present)],
		present: cloneSnapshot(next),
		future: nextFuture
	};
}

export function canUndo<T>(state: HistoryState<T>): boolean {
	return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
	return state.future.length > 0;
}
