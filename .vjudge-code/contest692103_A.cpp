#include <bits/stdc++.h>

using namespace std;

#define int long long

#define debug(x) #x << " = " << x

using LL = long long;
using VI = vector<int>;

const int kMaxN = 2e1 + 7;

int n;
string mo[kMaxN];

string moo(int x) {
  if (mo[x] != "") {
    return mo[x];
  }
  if (x == 0) {
    return mo[x] = "moo";
  } else {
    string ret = "";
    for (int i = 1; i <= x + 2; i++) {
      ret += 'o';
    }
    // cout << debug(ret) << '\n';
    ret = moo(x - 1) + "m" + ret + moo(x - 1);
    return mo[x] = ret;
  }
}

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  fill(mo, mo + kMaxN, "");
  cin >> n;
  // moo(n);
  // for (int i = 0; i <= n; i++) {
  //   cout << debug(mo[i]) << "\n";
  // }
  int len = moo(0).size(), cnt = 0;
  string now;
  while (len < n) {
    now = moo(++cnt);
    len = now.size();
  }
  cout << now[n - 1];
  return 0;
}