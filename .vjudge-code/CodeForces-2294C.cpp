#include <bits/stdc++.h>

using namespace std;

#define int long long

using LL = long long;
using VI = vector<int>;

const int kMaxN = 2e5 + 7;

int n, T, a[kMaxN], sum[kMaxN];

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  cin >> T;
  while (T--) {
    int AnsWer = 0;
    unordered_map<int, int> ans;
    cin >> n;
    sum[0] = 0;
    for (int i = 1; i <= n; i++) {
      cin >> a[i];
      sum[i] = sum[i - 1] + a[i];
    }
    for (int i = n - 2; i; --i) {
      ans[sum[i + 1]]++;
      if (sum[i] != -1) {
        if (sum[i] * (sum[n] + 1) % (sum[i] + 1)) {
          continue;
        }
        AnsWer += ans[sum[i] * (sum[n] + 1) / (sum[i] + 1)];
      } else if (sum[n] == -1) {
        AnsWer += n - i - 1;
      }
    }
    cout << AnsWer << '\n';
  }
  return 0;
}