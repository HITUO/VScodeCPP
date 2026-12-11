#include <bits/stdc++.h>

using namespace std;

#define int long long

using LL = int;
using VI = vector<int>;

const int kMaxN = 2e5 + 7, MOD = 1e9;

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  int n;
  string s;
  cin >> n >> s;
  vector<int> f(kMaxN, 0), nxt(kMaxN, 0);
  f[0] = 1;
  for (char c : s) {
    fill(nxt.begin(), nxt.end(), 0);
    for (int j = 0; j <= n; j++)
      nxt[j] = f[j];
    if (c == '(') {
      for (int j = 1; j <= n; j++) {
        nxt[j] = (nxt[j] + f[j - 1]) % MOD;
      }
    } else {
      for (int j = 0; j < n; j++) {
        nxt[j] = (nxt[j] + f[j + 1]) % MOD;
      }
    }
    f.swap(nxt);
  }
  int ans = f[0] % MOD;
  cout << ans << '\n';
  return 0;
}