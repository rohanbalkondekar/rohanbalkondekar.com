---
title: Chat with a CSV
date: 2024-01-12
layout: code
description: Inside DataAnalyzr, the Python agent we built at Lyzr to answer questions about tables. A worked example using car prices.
source: https://medium.com/@rohanbalkondekar/create-ai-data-science-agent-with-lyzr-286ff5199b15
---

When we built DataAnalyzr at Lyzr, I tried it on a CSV of car listings.

> Which tracks a car’s price more closely, mileage or engine size?

Engine size. The correlation with price was **0.17** for engine size and **0.02** for mileage. Both were weak.

## Inside DataAnalyzr

I designed the Python SDK around a table and a question. Here, `cars` is a pandas DataFrame and `query` is the question above.

```python
from lyzr import DataAnalyzr

agent = DataAnalyzr(df=cars)
agent.analysis_insights(query)
```

That last line hid most of the work. The agent planned the calculation, wrote Python and ran it against the table. If Python raised an exception, the agent read the error, revised the code and tried once more.

I could check both numbers directly in pandas using the same cleaned data.

```python
df = agent.df
price = df["price"]

for col in ("mileage",
            "engine_capacity"):
    r = price.corr(df[col])
    print(col, round(r, 2))
```

## A small Streamlit app

Here’s the [January 2024 SDK](https://pypi.org/project/lyzr/0.1.22/) in a chat app. It read `OPENAI_API_KEY` from the environment and ran generated Python locally.

```python
import streamlit as st
from lyzr import DataAnalyzr

agent = DataAnalyzr(
    df="cars_prices.csv"
)
ask = agent.analysis_insights
draw = agent.visualizations
plot = st.checkbox("Plot")
query = st.chat_input("Ask")

if query:
    st.write(query)
    if plot:
        images = draw(query)
        for image in images.values():
            st.image(image)
    else:
        st.write(ask(query))
```

I’d plot price against mileage next, one dot per car. A correlation near zero can still hide a curve or a few extreme listings.
