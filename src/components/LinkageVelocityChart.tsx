import React, { useRef, useEffect } from 'react';
import * as d3 from 'd3';

interface Props {
  data: { date: string; value: number }[];
}

export default function LinkageVelocityChart({ data }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    const width = 400;
    const height = 150;
    const margin = { top: 10, right: 10, bottom: 20, left: 30 };

    svg.selectAll("*").remove();

    const parsedData = data.map(d => ({
      date: d3.isoParse(d.date) || new Date(),
      value: d.value
    }));

    const x = d3.scaleTime()
      .domain(d3.extent(parsedData, d => d.date) as [Date, Date])
      .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
      .domain([0, d3.max(parsedData, d => d.value) || 100])
      .range([height - margin.bottom, margin.top]);

    const area = d3.area<{ date: Date; value: number }>()
      .x(d => x(d.date))
      .y0(y(0))
      .y1(d => y(d.value))
      .curve(d3.curveBasis);

    const line = d3.line<{ date: Date; value: number }>()
      .x(d => x(d.date))
      .y(d => y(d.value))
      .curve(d3.curveBasis);

    // Gradient
    const gradient = svg.append("defs")
      .append("linearGradient")
      .attr("id", "velocity-gradient")
      .attr("x1", "0%").attr("y1", "0%")
      .attr("x2", "0%").attr("y2", "100%");

    gradient.append("stop").attr("offset", "0%").attr("stop-color", "#3b82f6").attr("stop-opacity", 0.3);
    gradient.append("stop").attr("offset", "100%").attr("stop-color", "#3b82f6").attr("stop-opacity", 0);

    svg.append("path")
      .datum(parsedData)
      .attr("fill", "url(#velocity-gradient)")
      .attr("d", area);

    svg.append("path")
      .datum(parsedData)
      .attr("fill", "none")
      .attr("stroke", "#3b82f6")
      .attr("stroke-width", 2)
      .attr("d", line);

    // Axis
    svg.append("g")
      .attr("transform", `translate(0, ${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(5).tickSize(0))
      .attr("color", "rgba(255,255,255,0.2)")
      .selectAll("text")
      .attr("font-size", "8px")
      .attr("font-weight", "bold");

  }, [data]);

  return (
    <div className="w-full h-[150px]">
      <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid meet" />
    </div>
  );
}
