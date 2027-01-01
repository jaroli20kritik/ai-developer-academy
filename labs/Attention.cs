#:property PublishAot=false
string[] tokens = ["invoice", "was", "paid", "it"];
double[][] q = [[1, 0], [0, 1], [0, 1], [2, 0]];   // what each token looks for
double[][] k = [[2, 0], [0, 1], [0, 2], [0.5, 0]]; // what each token offers
double[][] v = [[10, 0], [0, 1], [0, 10], [1, 1]]; // what each token passes on

for (var i = 0; i < tokens.Length; i++)
{
    var scores = new double[tokens.Length];
    for (var j = 0; j < tokens.Length; j++)
        scores[j] = j <= i                           // causal mask: no looking ahead
            ? Dot(q[i], k[j]) / Math.Sqrt(k[j].Length)
            : double.NegativeInfinity;

    var w = Softmax(scores);
    var mixed = new double[2];
    for (var j = 0; j < tokens.Length; j++)
        for (var d = 0; d < 2; d++) mixed[d] += w[j] * v[j][d];

    Console.WriteLine($"{tokens[i],-8} weights [{string.Join(", ", w.Select(x => x.ToString("F2")))}]"
                    + $" -> ({mixed[0]:F2}, {mixed[1]:F2})");
}

static double Dot(double[] a, double[] b) => a.Zip(b, (x, y) => x * y).Sum();
static double[] Softmax(double[] s)
{
    var max = s.Max();
    var e = s.Select(x => Math.Exp(x - max)).ToArray();
    var sum = e.Sum();
    return e.Select(x => x / sum).ToArray();
}
