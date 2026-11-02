import { Text } from 'react-native';
import { splitTerms, type Term } from '../lib/glossary';
import { C } from '../lib/feedback';

export function TermText({ text, style, onTerm }: { text: string; style?: any; onTerm: (t: Term) => void }) {
  const parts = splitTerms(text);
  return (
    <Text style={style}>
      {parts.map((p, i) =>
        p.term ? (
          <Text
            key={i}
            onPress={() => onTerm(p.term!)}
            style={{ color: C.green, fontWeight: '800', textDecorationLine: 'underline' }}>
            {p.t}
          </Text>
        ) : (
          <Text key={i}>{p.t}</Text>
        )
      )}
    </Text>
  );
}

