// CJK letters and punctuation: commit messages are written in English.
const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'english-only': ({ raw }) => [
          !CJK.test(raw ?? ''),
          'write the whole commit message in English',
        ],
        'no-co-author': ({ raw }) => [
          !/^co-authored-by:/im.test(raw ?? ''),
          'do not add a Co-Authored-By trailer',
        ],
      },
    },
  ],
  rules: { 'english-only': [2, 'always'], 'no-co-author': [2, 'always'] },
};
