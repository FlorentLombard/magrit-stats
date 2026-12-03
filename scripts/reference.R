d <- read.csv('validation/fixture.csv')
write_ref <- function(name,x) write.table(x,paste0('validation/R_',name,'.csv'),sep=',',row.names=FALSE,col.names=FALSE,na='NA')
for (intercept in c(TRUE,FALSE)) {
 tag<-if(intercept)'regression' else 'noIntercept'
 m<-if(intercept) lm(y~x+z+w,d) else lm(y~x+z+w-1,d)
 s<-summary(m)
 write_ref(paste0(tag,'_coefficients'),cbind(s$coefficients,confint(m)))
 write_ref(paste0(tag,'_diagnostics'),cbind(predict(m),resid(m),rstandard(m),hatvalues(m),cooks.distance(m)))
 f<-s$fstatistic
 write_ref(paste0(tag,'_metrics'),c(s$r.squared,s$adj.r.squared,sqrt(mean(resid(m)^2)),mean(abs(resid(m))),s$sigma,unname(f[1]),pf(f[1],f[2],f[3],lower.tail=FALSE)))
}
write_ref('vif',sapply(c('x','z','w'),function(v)1/(1-summary(lm(reformulate(setdiff(c('x','z','w'),v),v),d))$r.squared)))
x<-d[c('x','z','w','y')]
for (scale in c(TRUE,FALSE)) {
 p<-prcomp(x,scale.=scale)
 tag<-if(scale)'pca' else 'pcaCentered'
 write_ref(paste0(tag,'_eigenvalues'),p$sdev^2)
 write_ref(paste0(tag,'_rotation'),p$rotation)
 write_ref(paste0(tag,'_scores'),p$x)
 write_ref(paste0(tag,'_correlation'),cor(x,p$x))
}
library(cluster)
for (distance in c('euclidean','manhattan')) for (method in c('single','complete','average','ward')) {
 if(distance=='manhattan'&&method=='ward')next
 ds<-dist(scale(x),method=distance)
 h<-hclust(ds,method=if(method=='ward')'ward.D2' else method)
 cl<-cutree(h,4)
 tag<-paste(distance,method,sep='_')
 write_ref(paste0(tag,'_height'),h$height)
 write_ref(paste0(tag,'_labels'),cl)
 write_ref(paste0(tag,'_silhouette'),silhouette(cl,ds)[,'sil_width'])
}
p<-prcomp(x,scale.=TRUE)
h<-hclust(dist(p$x),method='ward.D2')
write_ref('pcaWard_height',h$height)
write_ref('pcaWard_labels',cutree(h,4))
writeLines(c(R.version.string,paste('cluster',packageVersion('cluster'))),'validation/R_version.txt')
if(requireNamespace('FactoMineR',quietly=TRUE)){
 p<-FactoMineR::PCA(x,scale.unit=TRUE,ncp=ncol(x),graph=FALSE)
 write_ref('FactoMineR_eigenvalues',p$eig[,1]);write_ref('FactoMineR_coordinates',p$var$coord);write_ref('FactoMineR_individualContributions',p$ind$contrib);write_ref('FactoMineR_individualCos2',p$ind$cos2)
 writeLines(as.character(packageVersion('FactoMineR')),'validation/FactoMineR_version.txt')
}
