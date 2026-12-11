#include <bits/stdc++.h>

using namespace std;

#define int long long

using LL = long long;
using VI = vector<int>;

const int kMaxN = 2e5 + 7;

int n, c = LLONG_MIN, ans = LLONG_MIN;
VI a;

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  cin >> n;
  a.resize(n);
  for (int i = 0; i < n; i++) {
    cin >> a[i];
    c = max(0LL, c + a[i]);
    ans = max(ans, c);
  }
  cout << ans;
  return 0;
}