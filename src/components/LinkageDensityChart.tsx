import React, { useRef, useEffect } from 'react';
import * as d3 from 'd3';

interface DataPoint {
  region: string;
  count: number;
  color: string;
}

interface Props {
  data: DataPoint[];
}

export default function LinkageDensityChart({ data }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    const width = 400;
    const height = 300;
    const margin = { top: 20, right: 20, bottom: 40, left: 40 };

    svg.selectAll("*").remove();

    const x = d3.scaleBand()
      .domain(data.map(d => d.region))
      .range([margin.left, width - margin.right])
      .padding(0.4);

    const y = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.count) || 100])
      .nice()
      .range([height - margin.bottom, margin.top]);

    // Grid lines
    svg.append("g")
      .attr("class", "grid")
      .attr("transform", `translate(0, ${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickSize(-height + margin.top + margin.bottom).tickFormat(() => ""))
      .attr("color", "rgba(255,255,255,0.05)");

    svg.append("g")
      .attr("class", "grid")
      .attr("transform", `translate(${margin.left}, 0)`)
      .call(d3.axisLeft(y).tickSize(-width + margin.left + margin.right).tickFormat(() => ""))
      .attr("color", "rgba(255,255,255,0.05)");

    // Bars with glow
    const bars = svg.selectAll(".bar")
      .data(data)
      .enter()
      .append("g");

    bars.append("rect")
      .attr("x", d => x(d.region) || 0)
      .attr("y", d => y(d.count))
      .attr("width", x.bandwidth())
      .attr("height", d => height - margin.bottom - y(d.count))
      .attr("fill", d => d.color)
      .attr("opacity", 0.8)
      .attr("rx", 4);

    // Dynamic labels
    bars.append("text")
      .attr("x", d => (x(d.region) || 0) + x.bandwidth() / 2)
      .attr("y", d => y(d.count) - 5)
      .attr("text-anchor", "middle")
      .attr("fill", "white")
      .attr("font-size", "10px")
      .attr("font-weight", "bold")
      .text(d => d.count);

    // Axes
    svg.append("g")
      .attr("transform", `translate(0, ${height - margin.bottom})`)
      .call(d3.axisBottom(x))
      .attr("color", "rgba(255,255,255,0.2)")
      .selectAll("text")
      .attr("transform", "rotate(-45)")
      .style("text-anchor", "end")
      .attr("font-size", "8px")
      .attr("text-transform", "uppercase")
      .attr("letter-spacing", "0.1em");

  }, [data]);

  return (
    <div className="w-full h-[300px] flex items-center justify-center">
      <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" />
    </div>
  );
}
