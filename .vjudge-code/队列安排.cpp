#include <bits/stdc++.h>

using namespace std;

#define int long long

using LL = long long;
using VI = vector<int>;

const int kMaxN = 2e5 + 7;

list<int> l;
list<int>::iterator it[kMaxN];
bool mark[kMaxN];

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  int n;
  cin >> n;
  l.push_back(1);
  it[1] = l.begin();
  for (int i = 2; i <= n; ++i) {
    int k, p;
    cin >> k >> p;
    if (p == 0) {
      it[i] = l.insert(it[k], i);
    } else {
      auto tmp = it[k];
      tmp++;
      it[i] = l.insert(tmp, i);
    }
  }
  int m, x;
  cin >> m;
  while (m--) {
    cin >> x;
    if (mark[x]) {
      continue;
    }
    l.erase(it[x]);
    mark[x] = true;
  }
  for (auto iter = l.begin(); iter != l.end(); ++iter) {
    cout << *iter << ' ';
  }
  return 0;
}