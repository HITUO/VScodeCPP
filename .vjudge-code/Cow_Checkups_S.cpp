#include <bits/stdc++.h>

using namespace std;

#define int long long

using LL = long long;
using VI = vector<int>;

const int kMaxN = 5e5 + 7;

int n, a[kMaxN], b[kMaxN];
int cntA[kMaxN], cntB[kMaxN];

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  cin >> n;
  for (int i = 1; i <= n; i++) {
    cin >> a[i];
  }
  for (int i = 1; i <= n; i++) {
    cin >> b[i];
  }
  int ans = 0;
  for (int i = 1; i <= n; ++i) {
    if (a[i] == b[i]) {
      int left = 1LL * i * (i - 1) / 2;
      int right = 1LL * (n - i) * (n - i + 1) / 2;
      int center = min(i, n - i + 1);
      ans += left + right + center;
    }
  }
  int mid = (n + 1) / 2;
  cntA[a[mid]]++;
  cntB[b[mid]]++;
  for (int len = 1; len <= n / 2; ++len) {
    int r = mid + len;
    int l = mid - len;
    if (r <= n) {
      int pairs = cntA[b[r]] + cntB[a[r]];
      ans += pairs * (n - r + 1);
      cntA[a[r]]++;
      cntB[b[r]]++;
    }
    if (l >= 1) {
      int pairs = cntA[b[l]] + cntB[a[l]];
      ans += pairs * l;
      cntA[a[l]]++;
      cntB[b[l]]++;
    }
  }
  cout << ans << '\n';
  return 0;
}