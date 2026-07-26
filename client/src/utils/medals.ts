export interface Medal {
  name: string;
  color: string;
}

export const parseMedal = (m: string): Medal => {
  try {
    const parsed = JSON.parse(m);
    if (parsed && typeof parsed === 'object') {
      return { 
        name: parsed.name || m, 
        color: parsed.color || '#1475e1' 
      };
    }
    return { name: m, color: '#1475e1' };
  } catch {
    return { name: m, color: '#1475e1' };
  }
};
